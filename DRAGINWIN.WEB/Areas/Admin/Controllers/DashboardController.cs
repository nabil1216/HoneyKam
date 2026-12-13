using System;
using System.Collections.Generic;
using System.Linq;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB.Middlewares;
using Microsoft.AspNetCore.Mvc;

namespace DRAGINWIN.WEB.Areas.Admin.Controllers
{
    [Area("Admin")]
    [SuperAdminChecker]
    public class DashboardController : Controller
    {
        private readonly VideoManager _videoManager;
        private readonly UserManager _userManager;
        private readonly PlayManager _playManager;
        private readonly AdvertisementManager _advertisementManager;

        public DashboardController(VideoManager videoManager, UserManager userManager, PlayManager playManager, AdvertisementManager advertisementManager)
        {
            _videoManager = videoManager;
            _userManager = userManager;
            _playManager = playManager;
            _advertisementManager = advertisementManager;
        }

        private const int DashboardPageSize = 10;

        public IActionResult Dashboard(int videoPage = 1, int userPage = 1, int adPage = 1, string q = null)
        {
            var videos = _videoManager.GetAll().ToList();
            var users = _userManager.GetAll().ToList();
            var plays = _playManager.GetAll().ToList();
            var ads = _advertisementManager.GetAll().ToList();

            // Backfill AdminRank for any video that hasn't been ranked yet.
            var unranked = videos.Where(x => x.AdminRank == 0).ToList();
            if (unranked.Count > 0)
            {
                var max = videos.Count > 0 ? videos.Max(x => x.AdminRank) : 0;
                foreach (var video in unranked)
                {
                    max++;
                    video.AdminRank = max;
                    _videoManager.Update(video);
                }
            }

            var adminVideo = videos.FirstOrDefault(x => x.Link == "Admin");
            if (adminVideo != null)
            {
                foreach (var video in videos)
                {
                    video.PrimaryStatus = video.Id == adminVideo.Id ? 1 : 0;
                }
            }

            var usersById = users.ToDictionary(x => x.UserId, x => x.UserName);
            foreach (var video in videos)
            {
                video.UserName = usersById.GetValueOrDefault(video.UserId);
            }

            // channels whose owner is an admin account were added by an admin, not by a user
            ViewBag.AdminUserIds = users.Where(x => x.Role == 1).Select(x => x.UserId).ToHashSet();
            ViewBag.VideoCount = videos.Count;
            ViewBag.UserCount = users.Count;
            ViewBag.PlayCount = plays.Count;
            ViewBag.WinCount = plays.Count(x => x.Status == "Win");
            ViewBag.LooseCount = plays.Count(x => x.Status == "Loose");
            ViewBag.AdsCount = ads.Count;

            // search the channel list by title or by the owner's user name
            q = (q ?? "").Trim();
            var shown = videos.AsEnumerable();
            if (q.Length > 0)
            {
                shown = shown.Where(x => (x.Title ?? "").Contains(q, StringComparison.OrdinalIgnoreCase)
                                      || (x.UserName ?? "").Contains(q, StringComparison.OrdinalIgnoreCase));
            }
            ViewBag.VideoQuery = q;
            ViewBag.Videos = Paginate(shown.OrderBy(x => x.AdminRank).ToList(), videoPage, out int videoTotalPages);
            ViewBag.VideoPage = videoPage;
            ViewBag.VideoTotalPages = videoTotalPages;

            ViewBag.Users = Paginate(users, userPage, out int userTotalPages);
            ViewBag.UserPage = userPage;
            ViewBag.UserTotalPages = userTotalPages;

            ViewBag.Ads = Paginate(ads, adPage, out int adTotalPages);
            ViewBag.AdPage = adPage;
            ViewBag.AdTotalPages = adTotalPages;

            return View();
        }

        private static List<T> Paginate<T>(List<T> source, int page, out int totalPages)
        {
            totalPages = Math.Max(1, (int)Math.Ceiling(source.Count / (double)DashboardPageSize));
            page = Math.Clamp(page, 1, totalPages);
            return source.Skip((page - 1) * DashboardPageSize).Take(DashboardPageSize).ToList();
        }

        private const int PlayHistoryPageSize = 10;

        public IActionResult PlayHistory(int page = 1)
        {
            if (page < 1) page = 1;

            var users = _userManager.GetAll().ToDictionary(x => x.UserId, x => x.UserName);
            var plays = _playManager.GetAll().OrderByDescending(x => x.CreateDate).ToList();

            var totalPages = Math.Max(1, (int)Math.Ceiling(plays.Count / (double)PlayHistoryPageSize));
            page = Math.Min(page, totalPages);

            var pageItems = plays
                .Skip((page - 1) * PlayHistoryPageSize)
                .Take(PlayHistoryPageSize)
                .Select((x, i) => new
                {
                    Sl = (page - 1) * PlayHistoryPageSize + i + 1,
                    UserName = users.GetValueOrDefault(x.UserId) ?? "(unknown)",
                    x.CreateDate,
                    x.Status
                })
                .ToList();

            ViewBag.PlayHistory = pageItems;
            ViewBag.Page = page;
            ViewBag.TotalPages = totalPages;
            ViewBag.TotalCount = plays.Count;

            return View();
        }

        public IActionResult ExportUsersCsv()
        {
            var users = _userManager.GetAll().OrderBy(x => x.UserId).ToList();

            var csv = new System.Text.StringBuilder();
            csv.AppendLine("UserId,UserName,Email,CreateDate,Role");
            foreach (var u in users)
            {
                csv.AppendLine(string.Join(",",
                    u.UserId,
                    CsvField(u.UserName),
                    CsvField(u.Email),
                    CsvField(u.CreateDate.ToString("yyyy-MM-dd HH:mm:ss")),
                    u.Role == 1 ? "Admin" : "User"));
            }

            var bytes = System.Text.Encoding.UTF8.GetBytes(csv.ToString());
            return File(bytes, "text/csv", $"draginwin-users-{DateTime.Now:yyyyMMdd}.csv");
        }

        private static string CsvField(string value)
        {
            value ??= "";
            return value.Contains(',') || value.Contains('"')
                ? "\"" + value.Replace("\"", "\"\"") + "\""
                : value;
        }

        [HttpPost]
        public IActionResult SetUserRole(int userId, int role)
        {
            var user = _userManager.GetUserById(userId);
            if (user != null)
            {
                user.Role = role;
                _userManager.Update(user);
            }

            return Redirect("/Admin/Dashboard/Dashboard");
        }

        [HttpGet]
        public JsonResult GetAllChannelsAdmin()
        {
            var videos = _videoManager.GetAll().ToList();
            var adminVideo = videos.FirstOrDefault(x => x.Link == "Admin");

            foreach (var video in videos)
            {
                video.PrimaryStatus = adminVideo != null && video.Id == adminVideo.Id ? 1 : 0;
            }

            return Json(videos);
        }

        [HttpPost]
        public JsonResult DeleteChannelsAdmin(int channelId)
        {
            var video = _videoManager.GetFirstOrDefault(x => x.Id == channelId);
            if (video == null)
            {
                return Json(false);
            }

            return Json(_videoManager.Delete(video));
        }

        [HttpPost]
        public JsonResult UpdateAdminRankChannels(int channelId, int order)
        {
            return Json(MoveToRank(channelId, order));
        }

        // Puts a channel at a position in the site player order and shifts the ones in between.
        private bool MoveToRank(int channelId, int order)
        {
            var videos = _videoManager.GetAll().ToList();
            var target = videos.FirstOrDefault(x => x.Id == channelId);
            if (target == null)
            {
                return false;
            }
            if (order < target.AdminRank)
            {
                var toShift = videos.Where(x => x.AdminRank >= order && x.AdminRank < target.AdminRank);
                foreach (var video in toShift)
                {
                    video.AdminRank++;
                    _videoManager.Update(video);
                }
            }
            else if (order > target.AdminRank)
            {
                var toShift = videos.Where(x => x.AdminRank <= order && x.AdminRank > target.AdminRank);
                foreach (var video in toShift)
                {
                    if (video.AdminRank > 0)
                    {
                        video.AdminRank--;
                        _videoManager.Update(video);
                    }
                }
            }

            target.AdminRank = order;
            _videoManager.Update(target);

            return true;
        }


        // The star: this channel plays first in the site player for everyone (site player order 1).
        [HttpPost]
        public JsonResult Primarychannelsforadmin(int channelId)
        {
            var target = _videoManager.GetFirstOrDefault(x => x.Id == channelId);
            // a private channel is hidden from visitors, so it can't be what they see first
            if (target == null || target.Link == "Admin" || target.PrivacyStatus == 1)
            {
                return Json(false);
            }

            return Json(MoveToRank(channelId, 1));
        }

        [HttpPost]
        public JsonResult Privatechannelsforadmin(int channelId)
        {
            var video = _videoManager.GetFirstOrDefault(x => x.Id == channelId);
            if (video == null)
            {
                return Json(false);
            }

            video.PrivacyStatus = video.PrivacyStatus == 0 ? 1 : 0;
            _videoManager.Update(video);

            return Json(true);
        }
    }
}
