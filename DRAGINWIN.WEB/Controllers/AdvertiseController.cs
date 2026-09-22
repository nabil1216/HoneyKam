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
            var userId = HttpContext.Session.GetLoginUser()?.UserId ?? 0;

            if (model.Id == 0 && model.ImageLoFile == null)
            {
                ModelState.AddModelError(nameof(model.ImageLoFile), "The Image File field is required.");
            }

            if (!ModelState.IsValid)
            {
                return View(model);
            }

            Advertisement advertisement = _mapper.Map<Advertisement>(model);
            advertisement.UserId = userId;

            ENTITIES.SweetAlert.SweetAlert msg;
            if (advertisement.Id == 0)
            {
                advertisement.ImageFile = UploadedFile(model.ImageLoFile);

                int response = _advertisementManager.save(advertisement);// Save
                msg = response == -1 ? sweetAlert.Existing() : response == 1 ? sweetAlert.Save() : sweetAlert.Error();
            }
            else
            {
                // The generic Update() attaches and saves whatever is on this
                // entity with no ownership check of its own - verify the ad
                // being edited actually belongs to the caller here, otherwise
                // anyone could overwrite another user's ad by guessing its id.
                var existing = _advertisementManager.GetFirstOrDefault(x => x.Id == advertisement.Id && x.UserId == userId);
                if (existing == null)
                {
                    TempData["AlertCategory"] = "danger";
                    TempData["AlertMessage"] = "Could not update that advertisement.";
                    return Redirect("/Advertise");
                }

                // A fresh AdvertisementVM->Advertisement map has no ImageFile
                // unless a new one was uploaded this request - keep the
                // existing file in that case instead of overwriting it with null.
                advertisement.ImageFile = model.ImageLoFile != null
                    ? UploadedFile(model.ImageLoFile)
                    : existing.ImageFile;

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

            var userId = HttpContext.Session.GetLoginUser()?.UserId;
            if (userId != null)
            {
                ViewBag.MyAds = _advertisementManager.GetAll().Where(x => x.UserId == userId).ToList();
            }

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
