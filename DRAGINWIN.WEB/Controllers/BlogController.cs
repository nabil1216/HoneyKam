using System.Linq;
using DRAGINWIN.MANAGERS;
using Microsoft.AspNetCore.Mvc;

namespace DRAGINWIN.WEB.Controllers
{
    public class BlogController : Controller
    {
        private readonly AdvertisementManager _advertisementManager;

        public BlogController(AdvertisementManager advertisementManager)
        {
            _advertisementManager = advertisementManager;
        }

        public IActionResult ProductTitle(int id)
        {
            var advertisement = _advertisementManager.GetAll().FirstOrDefault(x => x.Id == id);
            if (advertisement == null)
            {
                return NotFound();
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
