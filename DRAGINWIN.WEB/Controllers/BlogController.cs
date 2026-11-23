using System.Linq;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.GATEWAY;
using DRAGINWIN.WEB;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DRAGINWIN.WEB.Controllers
{
    public class BlogController : Controller
    {
        private readonly AdvertisementManager _advertisementManager;

        private readonly DraginwinDbContext _db;

        public BlogController(AdvertisementManager advertisementManager, DraginwinDbContext db)
        {
            _advertisementManager = advertisementManager;
            _db = db;
        }

        public IActionResult ProductTitle(int id)
        {
            var advertisement = _advertisementManager.GetAll().FirstOrDefault(x => x.Id == id);
            if (advertisement == null)
            {
                return NotFound();
            }

            // Profile "Clicks" column: count each visitor opening the ad - not the advertiser looking at their
            // own ad, and not HEAD/prefetch calls. One atomic UPDATE so simultaneous visitors never lose a click.
            var viewerId = HttpContext.Session.GetLoginUser()?.UserId;
            if (HttpMethods.IsGet(Request.Method) && viewerId != advertisement.UserId)
            {
                _db.Database.ExecuteSqlInterpolated($"UPDATE Advertisements SET ClickCount = ClickCount + 1 WHERE Id = {id}");
            }

            // Client: "the product page looks ugly" - it is a React page now (ClientApp/product-detail).
            // The video link an advertiser typed can be any YouTube form (watch, youtu.be, Shorts, live...);
            // ChannelLinkParser turns it into the embeddable address, or nothing if it is not YouTube.
            var video = ChannelLinkParser.Parse(advertisement.VideoLink);
            ViewBag.VideoEmbedUrl = video.Ok && video.Status == 1
                ? video.Link + (video.Link.Contains("?") ? "&" : "?") + "rel=0"
                : null;

            return View(advertisement);
        }
    }
}
