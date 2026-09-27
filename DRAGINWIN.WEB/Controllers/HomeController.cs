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

            // Nico: "Always playing (something)" - if no admin-curated
            // channel and no logged-in user's own primary channel exist yet,
            // fall back to a fixed demo video instead of showing a blank
            // player. The client's original suggestions (a "G.I. Joe" or
            // "Inspector Gadget" 24/7 LIVE stream) turned out to not
            // actually be embeddable - confirmed broken in a real browser,
            // three different live-stream links in a row, while every
            // regular (non-live) YouTube video in the DB embeds fine. This
            // is a normal uploaded video instead of a live stream for that
            // reason. https://www.youtube.com/watch?v=6MfOUVMAcWU
            if (result.Count == 0)
            {
                result.Add(new { status = 1, link = "https://www.youtube.com/embed/6MfOUVMAcWU" });
            }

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
            var board = BuildBoard(_advertisementManager.GetAll().ToList());
            var loggedIn = HttpContext.Session.GetLoginUser() != null;

            return Json(new { board, loggedIn });
        }

        // The single place that decides what the 5x5 board contains, so game
        // rules can be applied here. Cards no longer move on the client, so
        // whatever this returns IS the round. Current rule: deal the shuffled
        // ads across the rows so no product repeats within a row (as long as
        // there are at least ColsPerRow ads), spreading products evenly
        // across rows instead of the old fully random per-slot pick.
        private const int BoardRows = 5;
        private const int ColsPerRow = 5;

        private List<object> BuildBoard(List<Advertisement> allAds)
        {
            var board = new List<object>();
            if (allAds.Count == 0) return board;

            var ads = allAds.OrderBy(x => Guid.NewGuid()).ToList();
            for (int row = 0; row < BoardRows; row++)
            {
                for (int col = 0; col < ColsPerRow; col++)
                {
                    var ad = ads[(row * ColsPerRow + col) % ads.Count];
                    board.Add(ShapeAdCard(ad, row * ColsPerRow + col));
                }
            }
            return board;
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

        private class PendingWin
        {
            public decimal PrizeAmount { get; set; }
            public int AwardedAdvertisementId { get; set; }
        }

        private const string PendingWinSessionKey = "PendingWin";

        // No [LoginRequired] - Nico: "if you are the winner then you need to
        // login, otherwise you can play the game" - anyone can pick/drag/
        // submit without an account. The win schedule only depends on which
        // turn number this is, not on who's playing, so a logged-out
        // visitor's turn count is tracked per-session instead of per-user
        // (Session:AnonPlays) and never touches the Plays table.
        //
        // If THIS turn is a winning one, the win is computed and stashed in
        // Session (not revealed, not recorded) and the client shows the
        // login modal instead. Recomputing the turn fresh from the now-
        // logged-in account's own DB history after login would almost never
        // land on the same winning turn number again (a brand-new signup's
        // first real play is turn 1, not wherever their anonymous play left
        // off) - that would show them losing right after being told they
        // won. So the pending win is claimed as-is on their very next
        // playinsert call once logged in, instead of being recomputed.
        [HttpPost]
        public JsonResult playinsert([FromBody] PlayInsertRequest request)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();

            if (sessionUser != null)
            {
                var pendingJson = HttpContext.Session.GetString(PendingWinSessionKey);
                if (pendingJson != null)
                {
                    var pending = Newtonsoft.Json.JsonConvert.DeserializeObject<PendingWin>(pendingJson);
                    HttpContext.Session.Remove(PendingWinSessionKey);

                    var pendingAd = _advertisementManager.GetFirstOrDefault(a => a.Id == pending.AwardedAdvertisementId);
                    _playManager.Add(new Play
                    {
                        Status = "Win",
                        CreateDate = DateTime.Now,
                        UserId = sessionUser.UserId,
                        GiftStatus = ENTITIES.GiftStatus.Unclaimed,
                        PrizeAmount = pending.PrizeAmount,
                        AwardedAdvertisementId = pending.AwardedAdvertisementId,
                    });

                    return Json(new
                    {
                        status = "Win",
                        prizeAmount = pending.PrizeAmount,
                        awarded = pendingAd == null ? null : new
                        {
                            id = pendingAd.Id,
                            title = pendingAd.Title,
                            price = pendingAd.Price,
                            imageUrl = string.IsNullOrEmpty(pendingAd.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : $"/Uploads/Advertisement/{pendingAd.ImageFile}",
                        },
                    });
                }
            }

            var previousPlays = sessionUser != null
                ? _playManager.GetAll().Count(x => x.UserId == sessionUser.UserId)
                : HttpContext.Session.GetInt32("AnonPlays") ?? 0;
            var turnInCycle = (previousPlays % CycleLength) + 1;

            object awarded = null;
            string status = "Loose";
            decimal? prizeAmount = null;
            int? awardedId = null;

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
                    status = "Win";
                    prizeAmount = tierAmount;
                    awardedId = closest.Id;
                    awarded = new
                    {
                        id = closest.Id,
                        title = closest.Title,
                        price = closest.Price,
                        imageUrl = string.IsNullOrEmpty(closest.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : $"/Uploads/Advertisement/{closest.ImageFile}",
                    };
                }
            }

            if (status == "Win" && sessionUser == null)
            {
                HttpContext.Session.SetString(PendingWinSessionKey, Newtonsoft.Json.JsonConvert.SerializeObject(
                    new PendingWin { PrizeAmount = prizeAmount.Value, AwardedAdvertisementId = awardedId.Value }));
                return Json(new { status = "RequiresLogin" });
            }

            if (sessionUser != null)
            {
                _playManager.Add(new Play
                {
                    Status = status,
                    CreateDate = DateTime.Now,
                    UserId = sessionUser.UserId,
                    GiftStatus = ENTITIES.GiftStatus.Unclaimed,
                    PrizeAmount = prizeAmount,
                    AwardedAdvertisementId = awardedId,
                });
            }
            else
            {
                HttpContext.Session.SetInt32("AnonPlays", previousPlays + 1);
            }

            return Json(new { status, prizeAmount, awarded });
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
