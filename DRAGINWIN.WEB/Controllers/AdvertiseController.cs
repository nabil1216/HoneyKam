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
using System.Threading.Tasks;
using Newtonsoft.Json;
using System.ComponentModel.DataAnnotations;
using System.IO;
using AutoMapper;
using Microsoft.AspNetCore.Hosting;

namespace DRAGINWIN.WEB.Controllers
{
    public class AdvertiseController : Controller
    {
        private readonly ILogger<AdvertiseController> _logger;
        private readonly IWebHostEnvironment webHostEnvironment;
        private readonly IMapper _mapper;
        private AdvertisementManager _advertisementManager;
        public SweetAlert.SweetAlert sweetAlert = new SweetAlert.SweetAlert();

        public AdvertiseController(ILogger<AdvertiseController> logger)
        {
            _logger = logger;
        }
        [HttpPost]
        public IActionResult Advertise(AdvertisementVM model)
        {
            if (ModelState.IsValid)
            {
                Advertisement advertisement = _mapper.Map<Advertisement>(model);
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
                        model.ImageFile = UploadedFile(model.ImageLoFile);
                        model.ImageFile = advertisement.ImageFile;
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
                //model = new CoreLocationVm();
                ModelState.Clear();
            }
            //Advertisement model1 = _advertisementManager.GetCoreLocation();
           //AdvertisementVM viewModel = _mapper.Map<AdvertisementVM>(model1);
            //viewModel = viewModel ?? new AdvertisementVM();

            return View();
        }



        // File Upload
        private string UploadedFile(IFormFile file)
        {
            string uniqueFileName = null;
            if (file != null)
            {
                string uploadsFolder = Path.Combine(webHostEnvironment.WebRootPath, "Content/Advertisement");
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
