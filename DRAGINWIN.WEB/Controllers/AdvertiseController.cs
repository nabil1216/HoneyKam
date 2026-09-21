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
using System.IO;
using AutoMapper;
using Microsoft.AspNetCore.Hosting;
using DRAGINWIN.WEB.Middlewares;
using DRAGINWIN.WEB;

namespace DRAGINWIN.WEB.Controllers
{
    public class AdvertiseController : Controller
    {
        private readonly ILogger<AdvertiseController> _logger;
        private readonly IWebHostEnvironment _webHostEnvironment;
        private readonly IMapper _mapper;
        private readonly AdvertisementManager _advertisementManager;
        public SweetAlert.SweetAlert sweetAlert = new SweetAlert.SweetAlert();

        public AdvertiseController(ILogger<AdvertiseController> logger, IMapper mapper, IWebHostEnvironment webHostEnvironment, AdvertisementManager advertisementManager)
        {
            _logger = logger;
            _mapper = mapper;
            _webHostEnvironment = webHostEnvironment;
            _advertisementManager = advertisementManager;
        }
        [LoginRequired]
        [HttpPost]
        public IActionResult Index(AdvertisementVM model)
        {
            if (!ModelState.IsValid)
            {
                return View(model);
            }

            Advertisement advertisement = _mapper.Map<Advertisement>(model);
            advertisement.UserId = HttpContext.Session.GetLoginUser()?.UserId ?? 0;

            ENTITIES.SweetAlert.SweetAlert msg;
            if (advertisement.Id == 0)
            {
                if (model.ImageLoFile != null)
                {
                    advertisement.ImageFile = UploadedFile(model.ImageLoFile);
                }

                int response = _advertisementManager.save(advertisement);// Save
                msg = response == -1 ? sweetAlert.Existing() : response == 1 ? sweetAlert.Save() : sweetAlert.Error();
            }
            else
            {
                if (model.ImageLoFile != null)
                {
                    advertisement.ImageFile = UploadedFile(model.ImageLoFile);
                }

                int response = _advertisementManager.updateAdvertisement(advertisement);// update
                msg = response == -1 ? sweetAlert.Existing() : response == 1 ? sweetAlert.Update() : sweetAlert.Error();
            }

            TempData["AlertCategory"] = msg.Category;
            TempData["AlertMessage"] = msg.Title + ": " + msg.Message;

            return Redirect("/Advertise");
        }

        public IActionResult Index()
        {
            ViewBag.AlertCategory = TempData["AlertCategory"];
            ViewBag.AlertMessage = TempData["AlertMessage"];
            return View();
        }

        // Front-end only for now - no processor is wired up yet (see the
        // "List Possible Processer(s)" doc, still an open decision).
        [LoginRequired]
        public IActionResult Payment()
        {
            return View();
        }

        [LoginRequired]
        [HttpPost]
        public JsonResult DeleteAds(int id)
        {
            var userId = HttpContext.Session.GetLoginUser().UserId;
            var ad = _advertisementManager.GetFirstOrDefault(x => x.Id == id && x.UserId == userId);
            if (ad == null)
            {
                return Json(false);
            }

            return Json(_advertisementManager.Delete(ad));
        }

        [SuperAdminChecker]
        [HttpPost]
        public JsonResult DeleteAdsAdmin(int id)
        {
            return Json(_advertisementManager.DeleteById(id));
        }



        // File Upload
        private string UploadedFile(IFormFile file)
        {
            string uniqueFileName = null;
            if (file != null)
            {
                string uploadsFolder = Path.Combine(_webHostEnvironment.WebRootPath, "Uploads/Advertisement");
                if (!(Directory.Exists(uploadsFolder)))
                {
                    Directory.CreateDirectory(uploadsFolder);
                }
                uniqueFileName = Guid.NewGuid().ToString() + "_" + file.FileName;
                string filePath = Path.Combine(uploadsFolder, uniqueFileName);
                using (var fileStream = new FileStream(filePath, FileMode.Create))
                {
                    file.CopyTo(fileStream);
                }
            }
            return uniqueFileName;
        }
    }
}
