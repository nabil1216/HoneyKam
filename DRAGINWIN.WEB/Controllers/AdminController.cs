using Microsoft.AspNetCore.Mvc;

namespace DRAGINWIN.WEB.Controllers
{
    public class AdminController : Controller
    {
        public IActionResult Dashboard()
        {
            return View();
        }
    }
}
