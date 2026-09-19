using System;
using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Mail;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Newtonsoft.Json;

namespace DRAGINWIN.WEB.Controllers
{
    public class AccountController : Controller
    {
        private readonly UserManager _userManager;
        private readonly SmtpSettings _smtpSettings;
        private readonly ILogger<AccountController> _logger;

        public AccountController(UserManager userManager, IOptions<SmtpSettings> smtpSettings, ILogger<AccountController> logger)
        {
            _userManager = userManager;
            _smtpSettings = smtpSettings.Value;
            _logger = logger;
        }

        public JsonResult LoginCred(string Email, string Password)
        {
            if (string.IsNullOrEmpty(Email) || string.IsNullOrEmpty(Password) || !(new EmailAddressAttribute().IsValid(Email)))
            {
                return Json("Invalid Email or Password!");
            }

            var user = _userManager.GetUserByEmail(Email);
            if (user == null)
            {
                return Json("Invalid Email!");
            }

            if (!_userManager.VerifyPassword(user, Password))
            {
                return Json("Incorrect Password!");
            }

            SignIn(user);

            return Json("success");
        }

        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            return RedirectToAction("Index", "Home");
        }

        public IActionResult Registration()
        {
            return View(new RegistrationViewModel());
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult Registration(RegistrationViewModel model)
        {
            if (_userManager.GetUserByEmail(model.Email) != null)
            {
                ModelState.AddModelError(nameof(model.Email), "This email is already registered.");
            }

            if (_userManager.IsUsernameTaken(model.UserName))
            {
                ModelState.AddModelError(nameof(model.UserName), "This username is already taken.");
            }

            if (!ModelState.IsValid)
            {
                return View(model);
            }

            var user = new User
            {
                UserName = model.UserName,
                FirstName = model.FirstName,
                Lastname = model.Lastname,
                ShipTo = model.ShipTo,
                Number = model.Number,
                Street = model.Street,
                Ext = model.Ext,
                City = model.City,
                Zip = model.Zip,
                Email = model.Email,
                Password = model.Password,
                Gender = model.Gender,
                DOB = model.DOB,
                CreateDate = DateTime.Now
            };

            var created = _userManager.Register(user);

            SignIn(created);

            return RedirectToAction("Index", "Home");
        }

        public IActionResult Help()
        {
            return View(new PasswordResetVm());
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult Help(PasswordResetVm model)
        {
            if (!ModelState.IsValid)
            {
                return View(model);
            }

            var user = _userManager.GetUserByEmail(model.Email);
            if (user == null)
            {
                ViewBag.result = "Fail";
                return View(model);
            }

            var code = new Random().Next(1000000).ToString("D6");
            HttpContext.Session.SetString("PasswordResetEmail", model.Email);
            HttpContext.Session.SetString("PasswordResetCode", code);

            try
            {
                SendResetCodeEmail(model.Email, code);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send password reset email to {Email}", model.Email);
            }

            return RedirectToAction("PasswordResetter");
        }

        public IActionResult PasswordResetter()
        {
            var email = HttpContext.Session.GetString("PasswordResetEmail");
            if (string.IsNullOrEmpty(email))
            {
                return RedirectToAction("Help");
            }

            return View(new PasswordResetVm { Email = email });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult PasswordResetter(PasswordResetVm model)
        {
            var email = HttpContext.Session.GetString("PasswordResetEmail");
            var code = HttpContext.Session.GetString("PasswordResetCode");

            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(code))
            {
                return RedirectToAction("Help");
            }

            if (model.ChangePassCode.ToString("D6") != code)
            {
                ModelState.AddModelError(nameof(model.ChangePassCode), "Code didn't match.");
            }

            if (!ModelState.IsValid)
            {
                model.Email = email;
                return View(model);
            }

            var user = _userManager.GetUserByEmail(email);
            var updated = user != null && _userManager.UpdatePassword(user.UserId, model.NewPassword);

            HttpContext.Session.Remove("PasswordResetEmail");
            HttpContext.Session.Remove("PasswordResetCode");

            TempData["PasswordUpdated"] = updated;

            return RedirectToAction("Index", "Home");
        }

        public IActionResult Privacy()
        {
            return View();
        }

        public IActionResult Terms()
        {
            return View();
        }

        public IActionResult Instructions()
        {
            return View();
        }

        private void SignIn(User user)
        {
            HttpContext.Session.SetString("LoginCred", JsonConvert.SerializeObject(user));
        }

        private void SendResetCodeEmail(string toEmail, string code)
        {
            if (string.IsNullOrEmpty(_smtpSettings.Password))
            {
                _logger.LogWarning("Smtp:Password is not configured - skipping password reset email to {Email}", toEmail);
                return;
            }

            var senderEmail = new MailAddress(_smtpSettings.SenderEmail, _smtpSettings.SenderName);
            var receiverEmail = new MailAddress(toEmail);

            using var smtp = new SmtpClient
            {
                Host = _smtpSettings.Host,
                Port = _smtpSettings.Port,
                EnableSsl = _smtpSettings.EnableSsl,
                UseDefaultCredentials = _smtpSettings.UseDefaultCredentials,
                Credentials = new NetworkCredential(senderEmail.Address, _smtpSettings.Password)
            };

            using var message = new MailMessage(senderEmail, receiverEmail)
            {
                Subject = "Password Reset code",
                Body = "Enter this code : " + code
            };

            smtp.Send(message);
        }
    }
}
