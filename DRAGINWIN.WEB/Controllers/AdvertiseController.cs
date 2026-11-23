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
using SixLabors.ImageSharp.Processing;
using SixLabors.ImageSharp.Formats.Jpeg;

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
        // Ad entry (client spec): 1 title, 2 picture (4:3), 3 designated website, 4 video (link or
        // upload), 5 description, 6 "Full Specs" link. Limits live in AdvertisementVM.
        [LoginRequired]
        [HttpPost]
        [RequestSizeLimit(AdvertisementVM.VideoMaxBytes + 10 * 1024 * 1024)]
        [RequestFormLimits(MultipartBodyLengthLimit = AdvertisementVM.VideoMaxBytes + 10 * 1024 * 1024)]
        public IActionResult Index(AdvertisementVM model)
        {
            var userId = HttpContext.Session.GetLoginUser()?.UserId ?? 0;

            if (model.Id == 0 && model.ImageLoFile == null)
            {
                ModelState.AddModelError(nameof(model.ImageLoFile), "Choose a product picture.");
            }
            if (model.ImageLoFile != null)
            {
                var imageError = CheckImage(model.ImageLoFile);
                if (imageError != null) ModelState.AddModelError(nameof(model.ImageLoFile), imageError);
            }

            model.ProductLink = NormalizeUrl(model.ProductLink);
            model.FullSpecsLink = NormalizeUrl(model.FullSpecsLink);
            model.VideoLink = string.IsNullOrWhiteSpace(model.VideoLink) ? null : NormalizeUrl(model.VideoLink);
            if (model.ProductLink == null) ModelState.AddModelError(nameof(model.ProductLink), "Enter a valid website, e.g. casio.com/camera810.");
            if (model.FullSpecsLink == null) ModelState.AddModelError(nameof(model.FullSpecsLink), "Enter a valid Full Specs link.");
            if (!string.IsNullOrWhiteSpace(Request.Form["VideoLink"]) && model.VideoLink == null)
                ModelState.AddModelError(nameof(model.VideoLink), "Enter a valid video link.");

            if (model.VideoUpload != null)
            {
                if (model.VideoUpload.Length > AdvertisementVM.VideoMaxBytes)
                    ModelState.AddModelError(nameof(model.VideoUpload), "Video must be 50 MB or smaller.");
                else if (!(model.VideoUpload.ContentType ?? "").StartsWith("video/"))
                    ModelState.AddModelError(nameof(model.VideoUpload), "Upload a video file (MP4, WebM...).");
            }

            if (!ModelState.IsValid)
            {
                ViewBag.MyAds = _advertisementManager.GetAll().Where(x => x.UserId == userId).ToList();
                return View(model);
            }

            Advertisement advertisement = _mapper.Map<Advertisement>(model);
            advertisement.UserId = userId;

            ENTITIES.SweetAlert.SweetAlert msg;
            if (advertisement.Id == 0)
            {
                advertisement.ImageFile = SaveAdImage(model.ImageLoFile);
                advertisement.VideoFile = model.VideoUpload != null ? UploadedFile(model.VideoUpload) : null;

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
                    ? SaveAdImage(model.ImageLoFile)
                    : existing.ImageFile;
                advertisement.VideoFile = model.VideoUpload != null
                    ? UploadedFile(model.VideoUpload)
                    : (model.VideoLink != null ? null : existing.VideoFile);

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



        // Picture rule: any real image up to 15 MB is accepted - it is cropped to 4:3 and compressed on save
        // (SaveAdImage), so the advertiser never has to resize anything.
        private static string CheckImage(IFormFile file)
        {
            if (file.Length > AdvertisementVM.ImageMaxBytes) return "Picture is too large (15 MB max).";
            try
            {
                using var stream = file.OpenReadStream();
                return SixLabors.ImageSharp.Image.Identify(stream) == null ? "That file is not a picture." : null;
            }
            catch (Exception)
            {
                return "That file is not a readable picture (use JPG, PNG or WebP).";
            }
        }

        // Centre-crop to 4:3, shrink to at most 1200x900 and save as a compressed JPEG.
        private string SaveAdImage(IFormFile file)
        {
            string uploadsFolder = Path.Combine(_webHostEnvironment.WebRootPath, "Uploads/Advertisement");
            Directory.CreateDirectory(uploadsFolder);
            string name = Guid.NewGuid().ToString() + ".jpg";
            using var image = SixLabors.ImageSharp.Image.Load(file.OpenReadStream());
            image.Mutate(x => x.AutoOrient().Resize(new SixLabors.ImageSharp.Processing.ResizeOptions
            {
                Size = new SixLabors.ImageSharp.Size(1200, 900),
                Mode = SixLabors.ImageSharp.Processing.ResizeMode.Crop,
                Position = SixLabors.ImageSharp.Processing.AnchorPositionMode.Center
            }));
            SixLabors.ImageSharp.ImageExtensions.SaveAsJpeg(image, Path.Combine(uploadsFolder, name), new JpegEncoder { Quality = 82 });
            return name;
        }

        // Advertisers type "casio.com/camera810" or paste a full address: store a clean http(s) URL, or null.
        private static string NormalizeUrl(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            raw = raw.Trim();
            if (!raw.Contains("://")) raw = "https://" + raw;
            if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri)) return null;
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return null;
            if (!uri.Host.Contains('.')) return null;
            return uri.ToString();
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
