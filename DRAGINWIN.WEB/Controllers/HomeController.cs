using DRAGINWIN.WEB.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.WEB.Middlewares;
using DRAGINWIN.WEB;

namespace DRAGINWIN.WEB.Controllers
{
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        private readonly ChatManager _chatManager;
        private readonly UserManager _userManager;
        private readonly VideoManager _videoManager;
        private readonly AdvertisementManager _advertisementManager;
        private readonly PlayManager _playManager;

        public HomeController(ILogger<HomeController> logger, ChatManager chatManager, UserManager userManager,
            VideoManager videoManager, AdvertisementManager advertisementManager, PlayManager playManager)
        {
            _logger = logger;
            _chatManager = chatManager;
            _userManager = userManager;
            _videoManager = videoManager;
            _advertisementManager = advertisementManager;
            _playManager = playManager;
        }

        public IActionResult Index()
        {
            return View();
        }

        public JsonResult GetVideoSlides()
        {
            var curated = _videoManager.GetAll()
                .Where(x => x.PrivacyStatus == 0)
                .OrderBy(x => x.AdminRank)
                .Where(p => p.Status == 0 || p.Link != "Admin")
                .ToList();

            // A logged-in user's own Primary channel (set from /Profile/Videos)
            // is guaranteed a slot even if it was never admin-ranked - without
            // this, AdminRank only ever gets assigned when an admin visits the
            // dashboard, so a self-service channel add/Primary toggle had no
            // way to ever actually show up here.
            var sessionUser = HttpContext.Session.GetLoginUser();
            var ownPrimary = sessionUser != null
                ? _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.PrimaryStatus == 1)
                : null;

            var slides = new List<Videos>();
            if (ownPrimary != null)
            {
                slides.Add(ownPrimary);
            }
            slides.AddRange(curated.Where(v => ownPrimary == null || v.Id != ownPrimary.Id));

            var result = slides.Take(6).Select(p => new { status = p.Status, link = p.Link }).ToList();

            return Json(new { slides = result });
        }

        private object ShapeAdCard(Advertisement ad, int? index = null)
        {
            return new
            {
                index,
                id = ad.Id,
                title = ad.Title,
                imageUrl = string.IsNullOrEmpty(ad.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : $"/Uploads/Advertisement/{ad.ImageFile}",
                productLink = ad.ProductLink,
                videoEmbedUrl = YouTubeEmbedUrl(ad.VideoLink),
                videoLink = ad.VideoLink,
                productInfo = ad.ProductInfo,
                fullSpecification = ad.FullSpecification,
            };
        }

        public JsonResult GetPlayBoard()
        {
            var ads = _advertisementManager.GetAll().OrderBy(x => Guid.NewGuid()).ToList();

            var board = new List<object>();
            for (int i = 0; i < 25 && ads.Count > 0; i++)
            {
                board.Add(ShapeAdCard(ads[i % ads.Count], i));
            }

            // Full ad pool (client-side rotation picks from this to auto-cycle
            // unpicked board slots - Nico's "random rotate within entire row").
            var pool = ads.Select(ad => ShapeAdCard(ad)).ToList();

            var loggedIn = HttpContext.Session.GetLoginUser() != null;

            return Json(new { board, pool, loggedIn });
        }

        private static string YouTubeEmbedUrl(string url)
        {
            if (string.IsNullOrEmpty(url)) return null;
            var match = System.Text.RegularExpressions.Regex.Match(url, @"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]{6,})");
            return match.Success ? $"https://www.youtube.com/embed/{match.Groups[1].Value}?autoplay=1&mute=1&rel=0" : null;
        }

        public JsonResult GetAllChatSubmit()
        {
            var chats = _chatManager.GetAll();
            var users = _userManager.GetAll();
            var chatList = (from user in users
                            join chat in chats

                            on user.UserId equals chat.UserId
                            orderby chat.ChatId descending
                            select new ChatModel
                            {
                                UserName = user.UserName,
                                Message = chat.Message,
                                CreateDate = chat.CreateDate,
                                UserId = user.UserId,
                                ChatId = chat.ChatId
                            }).Take(15).ToList();
            chatList.Reverse(); // oldest first, matching send/render order

            var sessionUser = HttpContext.Session.GetLoginUser();

            return Json(new { messages = chatList, loggedIn = sessionUser != null, userId = sessionUser?.UserId });
        }

        public IActionResult PlayList()
        {
            var plays = _playManager.GetAll();
            var users = _userManager.GetAll();

            var playList = (from a in plays
                             join b in users on a.UserId equals b.UserId
                             orderby a.CreateDate
                             select new PlayModel
                             {
                                 PlayId = a.PlayId,
                                 UserName = b.UserName,
                                 CreateDate = a.CreateDate,
                                 Status = a.Status,
                             }).ToList();

            ViewBag.PlayList = playList;

            return View();
        }

        public IActionResult LearnMore()
        {
            return View();
        }

        public IActionResult About()
        {
            return View();
        }

        public IActionResult Contact()
        {
            return View();
        }

        // Pre-determined win schedule for a 4320-turn cycle, per user (Nico's
        // "Dollar Prize Amount At Number Turn" spec): turn number within the
        // user's own cycle -> dollar tier won on that turn. Every other turn
        // loses. Cycle repeats once a user passes turn 4320.
        private const int CycleLength = 4320;

        private static readonly Dictionary<int, decimal> TurnPrizeTiers = BuildTurnPrizeTiers();

        private static Dictionary<int, decimal> BuildTurnPrizeTiers()
        {
            var tiers = new Dictionary<int, decimal>();
            for (int turn = 160; turn <= CycleLength; turn += 160)
            {
                tiers[turn] = 5m;
            }
            int[] tenDollarTurns = { 481, 962, 1443, 1924, 2405, 2886, 3367, 3848, 4317 };
            foreach (var turn in tenDollarTurns)
            {
                tiers[turn] = 10m;
            }
            tiers[2881] = 20m;
            tiers[4318] = 50m;
            tiers[4319] = 100m;
            return tiers;
        }

        public class PlayInsertRequest
        {
            public List<int> AdvertisementIds { get; set; }
        }

        [LoginRequired]
        [HttpPost]
        public JsonResult playinsert([FromBody] PlayInsertRequest request)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var previousPlays = _playManager.GetAll().Count(x => x.UserId == sessionUser.UserId);
            var turnInCycle = (previousPlays % CycleLength) + 1;

            var play = new Play
            {
                Status = "Loose",
                CreateDate = DateTime.Now,
                UserId = sessionUser.UserId,
                GiftStatus = ENTITIES.GiftStatus.Unclaimed
            };

            object awarded = null;
            if (TurnPrizeTiers.TryGetValue(turnInCycle, out var tierAmount)
                && request?.AdvertisementIds != null && request.AdvertisementIds.Count > 0)
            {
                var candidates = _advertisementManager.GetAll()
                    .Where(a => request.AdvertisementIds.Contains(a.Id))
                    .ToList();
                var closest = candidates
                    .OrderBy(a => Math.Abs(a.Price - tierAmount))
                    .FirstOrDefault();

                if (closest != null)
                {
                    play.Status = "Win";
                    play.PrizeAmount = tierAmount;
                    play.AwardedAdvertisementId = closest.Id;
                    awarded = new
                    {
                        id = closest.Id,
                        title = closest.Title,
                        price = closest.Price,
                        imageUrl = string.IsNullOrEmpty(closest.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : $"/Uploads/Advertisement/{closest.ImageFile}",
                    };
                }
            }

            _playManager.Add(play);

            return Json(new { status = play.Status, prizeAmount = play.PrizeAmount, awarded });
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
