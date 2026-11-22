using System.IO;
using System.Linq;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB.Middlewares;
using DRAGINWIN.WEB.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;

namespace DRAGINWIN.WEB.Controllers
{
    [Route("Profile")]
    public class ProfileController : Controller
    {
        private readonly UserManager _userManager;
        private readonly VideoManager _videoManager;
        private readonly ChannelCategoryManager _categoryManager;
        private readonly AdvertisementManager _advertisementManager;
        private readonly PlayManager _playManager;
        private readonly IWebHostEnvironment _webHostEnvironment;

        public ProfileController(UserManager userManager, VideoManager videoManager, AdvertisementManager advertisementManager,
            PlayManager playManager, IWebHostEnvironment webHostEnvironment, ChannelCategoryManager categoryManager)
        {
            _userManager = userManager;
            _videoManager = videoManager;
            _categoryManager = categoryManager;
            _advertisementManager = advertisementManager;
            _playManager = playManager;
            _webHostEnvironment = webHostEnvironment;
        }

        [HttpGet("")]
        [HttpGet("{username}")]
        public IActionResult Profile(string username)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            User target;

            if (string.IsNullOrEmpty(username))
            {
                if (sessionUser == null)
                {
                    return Redirect("/");
                }

                target = _userManager.GetUserById(sessionUser.UserId);
            }
            else
            {
                target = _userManager.GetUserByUserName(username);
                if (target == null)
                {
                    return NotFound();
                }
            }

            var isOwnProfile = sessionUser != null && sessionUser.UserId == target.UserId;

            var videos = _videoManager.GetAll()
                .Where(x => x.Link != "Admin" && x.UserId == target.UserId && (isOwnProfile || x.PrivacyStatus == 0))
                .OrderBy(x => x.Rank).ThenBy(x => x.Id)
                .ToList();

            var ads = _advertisementManager.GetAll().ToList();
            var wins = _playManager.GetAll()
                .Where(x => x.UserId == target.UserId && x.Status == "Win")
                .OrderByDescending(x => x.CreateDate)
                .ToList();

            ViewBag.IsOwnProfile = isOwnProfile;
            ViewBag.Categories = _categoryManager.GetAll().Where(x => x.IsActive).OrderBy(x => x.Rank).ThenBy(x => x.Id)
                .Select(x => new { id = x.Id, name = x.Name }).ToList();
            ViewBag.Video = videos;
            ViewBag.Ads = ads.Where(x => x.UserId == target.UserId).ToList();
            ViewBag.Wins = wins.Count;
            // Item Won table - only shown on your own profile, matches the
            // doc's mockup and the same privacy stance as UploadFiles/Edit.
            ViewBag.ItemsWon = isOwnProfile
                ? wins.Select(p => new
                {
                    p.PlayId,
                    p.GiftStatus,
                    Item = ads.FirstOrDefault(a => a.Id == p.AwardedAdvertisementId),
                }).ToList()
                : null;

            return View(target);
        }

        [HttpPost("UpdateGiftStatus")]
        [LoginRequired]
        public JsonResult UpdateGiftStatus(int playId, GiftStatus status)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var play = _playManager.GetFirstOrDefault(x => x.PlayId == playId && x.UserId == sessionUser.UserId);
            if (play == null)
            {
                return Json(false);
            }

            play.GiftStatus = status;
            _playManager.Update(play);

            return Json(true);
        }

        [HttpGet("PlayList")]
        [LoginRequired]
        public IActionResult PlayList()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            ViewBag.PlayList = _playManager.GetAll().Where(x => x.UserId == sessionUser.UserId).ToList();
            return View();
        }

        [HttpGet("Videos")]
        [LoginRequired]
        public IActionResult Videos()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            ViewBag.Username = sessionUser.UserName;
            return View();
        }

        [HttpPost("UploadFiles")]
        [LoginRequired]
        public IActionResult UploadFiles(IFormFile file)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();

            if (file != null)
            {
                var uploadsFolder = Path.Combine(_webHostEnvironment.WebRootPath, "img", "ProfileImage");
                Directory.CreateDirectory(uploadsFolder);
                var path = Path.Combine(uploadsFolder, sessionUser.UserId + ".jpg");

                using var image = Image.Load(file.OpenReadStream());
                if (image.Width > 500 || image.Height > 500)
                {
                    image.Mutate(x => x.Resize(new ResizeOptions { Size = new Size(500, 500), Mode = ResizeMode.Max }));
                }

                image.Save(path, new JpegEncoder());
            }

            return Redirect("/Profile");
        }

        // UserName is intentionally not accepted here - Nico's notes flagged
        // "if name changed, what happens to address/domain" as an open
        // question, and Profile/{username} routes off it, so it stays static.
        [HttpPost("UpdateProfile")]
        [LoginRequired]
        public IActionResult UpdateProfile(string dob, string email, string gender, string firstName, string lastname,
            string number, string street, string ext, string city, string zip)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var user = _userManager.GetUserById(sessionUser.UserId);
            if (user == null)
            {
                return Redirect("/Profile");
            }

            user.DOB = dob;
            user.Email = email;
            user.Gender = gender;
            user.FirstName = firstName;
            user.Lastname = lastname;
            user.Number = number;
            user.Street = street;
            user.Ext = ext;
            user.City = city;
            user.Zip = zip;
            _userManager.Update(user);

            HttpContext.Session.SetString("LoginCred", JsonConvert.SerializeObject(user));

            return Redirect("/Profile");
        }

        // Nico's spec: paste a normal YouTube URL (watch?v=... or youtu.be/...)
        // and it should just work, not require manually editing it into
        // .../embed/ID first. The video slideshow (ClientApp/video's
        // embedUrl()) appends "?rel=0&autoplay=1&mute=1" directly onto
        // whatever's stored here for status==1 (YouTube), so a stored
        // watch?v= link produces a broken double-"?" URL and silently fails
        // to embed - this wasn't just a convenience ask, it was a real bug.
        // Twitch (status==0) expects a bare channel name, not a full URL,
        // for the same reason (?channel={link} in the player.twitch.tv src).
        // Client: "channel entry page is confusing... make the embedded things
        // easier" - the actual parsing now lives in ChannelLinkParser, which also
        // understands Shorts/live links, playlists, a channel's live page and a
        // pasted <iframe> embed code, and works out YouTube vs Twitch by itself.
        // Anything it can't read is stored as typed, like before, so old callers
        // that send a link + status keep working.
        private static (string Link, int Status) NormalizeChannelLink(string link, int status)
        {
            if (string.IsNullOrWhiteSpace(link)) return (link, status);
            var parsed = ChannelLinkParser.Parse(link);
            return parsed.Ok ? (parsed.Link, parsed.Status) : (link.Trim(), status);
        }

        // Live check used by the add-channel box: what did we understand, does it
        // embed, and what should the title be. YouTube's own oEmbed answers the
        // title for a single video (server-side, 3s cap, only ever for an id that
        // already passed the 11-character id check, so it can't be pointed elsewhere).
        [HttpGet("ResolveChannel")]
        [LoginRequired]
        public async System.Threading.Tasks.Task<JsonResult> ResolveChannel(string input)
        {
            var r = ChannelLinkParser.Parse(input);
            if (r.Ok && r.Kind == "youtube-video")
            {
                r.SuggestedTitle = await FetchYouTubeTitle(r.VideoId);
            }
            return Json(new { ok = r.Ok, status = r.Status, kind = r.Kind, link = r.Link, detected = r.Detected, message = r.Message, suggestedTitle = r.SuggestedTitle });
        }

        private async System.Threading.Tasks.Task<string> FetchYouTubeTitle(string videoId)
        {
            try
            {
                var http = HttpContext.RequestServices.GetService(typeof(System.Net.Http.IHttpClientFactory)) as System.Net.Http.IHttpClientFactory;
                if (http == null) return null;
                using var cts = new System.Threading.CancellationTokenSource(System.TimeSpan.FromSeconds(3));
                var url = "https://www.youtube.com/oembed?format=json&url=" + System.Uri.EscapeDataString("https://www.youtube.com/watch?v=" + videoId);
                using var resp = await http.CreateClient("").GetAsync(url, cts.Token);
                if (!resp.IsSuccessStatusCode) return null;
                var json = JsonConvert.DeserializeObject<Newtonsoft.Json.Linq.JObject>(await resp.Content.ReadAsStringAsync());
                return (string)json?["title"];
            }
            catch
            {
                return null; // offline / slow / blocked: the title is only a convenience
            }
        }

        // Categories a channel can be filed under (Sports, Entertainment, ...), in the
        // admin's display order. Hidden ones are left out of the picker.
        [HttpGet("GetChannelCategories")]
        public JsonResult GetChannelCategories()
        {
            return Json(_categoryManager.GetAll().Where(x => x.IsActive).OrderBy(x => x.Rank).ThenBy(x => x.Id)
                .Select(x => new { id = x.Id, name = x.Name }).ToList());
        }

        // Only an existing, visible category sticks; anything else (missing, stale,
        // hand-edited request) falls back to "Other" so a channel is never left untagged.
        private int ResolveCategoryId(int categoryId)
        {
            var all = _categoryManager.GetAll();
            if (all.Any(x => x.Id == categoryId && x.IsActive)) return categoryId;
            return all.Where(x => x.IsActive && x.Name == "Other").Select(x => x.Id).FirstOrDefault();
        }

        [HttpPost("Submitchannels")]
        [LoginRequired]
        public JsonResult Submitchannels(string title, string name, int status, int categoryId = 0)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var rank = _videoManager.GetAll().Count(x => x.UserId == sessionUser.UserId);

            var (storedLink, storedStatus) = NormalizeChannelLink(name, status);
            _videoManager.Add(new Videos
            {
                Link = storedLink,
                UserId = sessionUser.UserId,
                Status = storedStatus,
                Title = title,
                Rank = rank,
                PrivacyStatus = 0,
                CategoryId = ResolveCategoryId(categoryId)
            });

            return Json(_videoManager.GetAll().Where(x => x.UserId == sessionUser.UserId).OrderBy(x => x.Rank).ThenBy(x => x.Id).ToList());
        }

        [HttpGet("GetAllChannels")]
        [LoginRequired]
        public JsonResult GetAllChannels()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            return Json(_videoManager.GetAll().Where(x => x.UserId == sessionUser.UserId).OrderBy(x => x.Rank).ThenBy(x => x.Id).ToList());
        }

        [HttpGet("GetAllChannelsProfile")]
        [LoginRequired]
        public JsonResult GetAllChannelsProfile()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var videos = _videoManager.GetAll()
                .OrderByDescending(x => x.UserId == sessionUser.UserId)
                .ThenBy(x => x.PrimaryStatus)
                .ToList();

            return Json(videos);
        }

        [HttpPost("ActiveChannels")]
        [LoginRequired]
        public JsonResult ActiveChannels(int channelId)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.Id == channelId);
            if (video == null)
            {
                return Json(false);
            }

            video.Status = 1;
            _videoManager.Update(video);

            return Json(true);
        }

        [HttpPost("StopVideo")]
        [LoginRequired]
        public JsonResult StopVideo()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.PrimaryStatus == 1);
            if (video == null)
            {
                return Json(false);
            }

            video.AutoPlay = video.AutoPlay == 0 ? 1 : 0;
            _videoManager.Update(video);

            return Json(true);
        }

        [HttpPost("muteVideo")]
        [LoginRequired]
        public JsonResult muteVideo()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.PrimaryStatus == 1);
            if (video == null)
            {
                return Json(false);
            }

            video.AutoMute = video.AutoMute == 0 ? 1 : 0;
            _videoManager.Update(video);

            return Json(true);
        }

        [HttpPost("DeleteChannels")]
        [LoginRequired]
        public JsonResult DeleteChannels(int channelId)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.Id == channelId);
            if (video == null)
            {
                return Json(false);
            }

            return Json(_videoManager.Delete(video));
        }

        [HttpGet("GetChannels")]
        [LoginRequired]
        public JsonResult GetChannels(int channelId)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.Id == channelId);
            return Json(video);
        }

        [HttpPost("Updatechannels")]
        [LoginRequired]
        public JsonResult Updatechannels(int channelId, string title, string name, int status, int categoryId = 0)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.Id == channelId && x.UserId == sessionUser.UserId);
            if (video == null)
            {
                return Json(false);
            }

            var (storedLink, storedStatus) = NormalizeChannelLink(name, status);
            video.Title = title;
            video.Link = storedLink;
            video.Status = storedStatus;
            video.CategoryId = ResolveCategoryId(categoryId);
            _videoManager.Update(video);

            return Json(true);
        }

        [HttpPost("UpdateRankChannels")]
        [LoginRequired]
        public JsonResult UpdateRankChannels(int channelId, int order)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var videos = _videoManager.GetAll().Where(x => x.UserId == sessionUser.UserId).ToList();
            var target = videos.FirstOrDefault(x => x.Id == channelId);
            if (target == null)
            {
                return Json(false);
            }

            if (order < target.Rank)
            {
                var toShift = videos.Where(x => x.Rank >= order && x.Rank < target.Rank);
                foreach (var video in toShift)
                {
                    video.Rank++;
                    _videoManager.Update(video);
                }
            }
            else if (order > target.Rank)
            {
                var toShift = videos.Where(x => x.Rank <= order && x.Rank > target.Rank);
                foreach (var video in toShift)
                {
                    if (video.Rank > 0)
                    {
                        video.Rank--;
                        _videoManager.Update(video);
                    }
                }
            }

            target.Rank = order;
            _videoManager.Update(target);

            return Json(true);
        }

        // Client: "primary and serial number is confusing". The page now shows
        // positions 1, 2, 3 with Up/Down buttons instead of a box to type a 0-based
        // number into. Moving swaps with the neighbour in the list the person sees
        // (Rank, then Id), and renumbers everything 0..n-1 while it is at it: Add
        // gives a new channel Rank = how many they already have, so deleting and
        // adding can leave two channels with the same Rank, which the old
        // "type a number" shifting handled badly.
        [HttpPost("MoveChannel")]
        [LoginRequired]
        public JsonResult MoveChannel(int channelId, string direction)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var list = _videoManager.GetAll()
                .Where(x => x.UserId == sessionUser.UserId)
                .OrderBy(x => x.Rank).ThenBy(x => x.Id)
                .ToList();

            var i = list.FindIndex(x => x.Id == channelId);
            if (i < 0) return Json(false);

            var j = direction == "up" ? i - 1 : direction == "down" ? i + 1 : -1;
            if (j < 0 || j >= list.Count) return Json(false);

            (list[i], list[j]) = (list[j], list[i]);
            for (var k = 0; k < list.Count; k++)
            {
                if (list[k].Rank != k)
                {
                    list[k].Rank = k;
                    _videoManager.Update(list[k]);
                }
            }

            return Json(true);
        }

        [HttpPost("Privacychannels")]
        [LoginRequired]
        public JsonResult Privacychannels(int channelId)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var video = _videoManager.GetFirstOrDefault(x => x.UserId == sessionUser.UserId && x.Id == channelId);
            if (video == null)
            {
                return Json(false);
            }

            video.PrivacyStatus = video.PrivacyStatus == 1 ? 0 : 1;
            _videoManager.Update(video);

            return Json(true);
        }

        [HttpPost("Primarychannels")]
        [LoginRequired]
        public JsonResult Primarychannels(int channelId)
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var videos = _videoManager.GetAll().Where(x => x.UserId == sessionUser.UserId).ToList();
            var target = videos.FirstOrDefault(x => x.Id == channelId);
            if (target == null)
            {
                return Json(false);
            }

            var currentPrimary = videos.FirstOrDefault(x => x.PrimaryStatus == 1);
            if (currentPrimary != null)
            {
                target.AutoMute = currentPrimary.AutoMute;
                target.AutoPlay = currentPrimary.AutoPlay;

                currentPrimary.PrimaryStatus = 0;
                _videoManager.Update(currentPrimary);
            }

            target.PrimaryStatus = 1;
            _videoManager.Update(target);

            return Json(true);
        }
    }
}
