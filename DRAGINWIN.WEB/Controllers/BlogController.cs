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

            return View(advertisement);
        }
    }
}
