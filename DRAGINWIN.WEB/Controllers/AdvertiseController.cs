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
        [HttpPost]
        public IActionResult Index(AdvertisementVM model)
        {
            if (ModelState.IsValid)
            {
                Advertisement advertisement = _mapper.Map<Advertisement>(model);
                advertisement.UserId = HttpContext.Session.GetLoginUser()?.UserId ?? 0;

                if (advertisement.Id == 0)
                {
                    if (model.ImageLoFile != null)
                    {
                        advertisement.ImageFile = UploadedFile(model.ImageLoFile);
                    }

                    int response = _advertisementManager.save(advertisement);// Save
                    if (response == -1)
                    {
                        ViewBag.msg = sweetAlert.Existing();
                    }
                    else if (response == 1)
                    {
                        ViewBag.msg = sweetAlert.Save();
                    }
                    else
                    {
                        ViewBag.msg = sweetAlert.Error();
                    }
                }
                else
                {
                    if (model.ImageLoFile != null)
                    {
                        advertisement.ImageFile = UploadedFile(model.ImageLoFile);
                    }

                    int response = _advertisementManager.updateAdvertisement(advertisement);// update

                    if (response == -1)
                    {
                        ViewBag.msg = sweetAlert.Existing();
                    }
                    else if (response == 1)
                    {
                        ViewBag.msg = sweetAlert.Update();
                    }
                    else
                    {
                        ViewBag.msg = sweetAlert.Error();
                    }
                }

                ModelState.Clear();
                return View();
            }

            return View(model);
        }

        public IActionResult Index()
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
