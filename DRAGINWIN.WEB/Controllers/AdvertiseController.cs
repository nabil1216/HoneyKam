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

namespace DRAGINWIN.WEB.Controllers
{
    public class AdvertiseController : Controller
    {
        private readonly ILogger<AdvertiseController> _logger;

        public AdvertiseController(ILogger<AdvertiseController> logger)
        {
            _logger = logger;
        }
        public IActionResult Index()
        {
            return View();
        }
    }
}
