using System;
using System.Linq;
using System.Collections.Generic;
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

        // Client: "when we try to join through the pop-up, after pressing submit it redirects us to
        // another page". The pop-up's Join tab was never wired up - its button was a plain link to
        // the full Registration page, throwing away what had been typed. This is the pop-up's own
        // sign-up: it answers JSON (a message per field, so the pop-up can show each next to its
        // box) and, on success, signs the new player in so the page can simply refresh in place.
        // Same account creation as the full Registration page, with the same rules plus a minimum
        // password length.
        [HttpPost]
        [ValidateAntiForgeryToken]
        public JsonResult JoinJson(string email, string userName, string password, string retypePassword)
        {
            email = (email ?? "").Trim();
            userName = (userName ?? "").Trim();
            var errors = new Dictionary<string, string>();

            if (string.IsNullOrEmpty(email) || !new EmailAddressAttribute().IsValid(email))
                errors["email"] = "Enter a valid email address.";
            else if (_userManager.GetUserByEmail(email) != null)
                errors["email"] = "That email is already registered - use Enter to log in.";

            if (string.IsNullOrEmpty(userName))
                errors["userName"] = "Choose a username.";
            else if (userName.Length < 3 || userName.Length > 30)
                errors["userName"] = "Use 3 to 30 characters.";
            else if (_userManager.IsUsernameTaken(userName))
                errors["userName"] = "That username is already taken.";

            // Client: the pop-up shows a live checklist of what the password needs; these are the same
            // rules, enforced here too (a page can always be bypassed). Letters/digits are Unicode-aware,
            // "special" is anything that is not a letter, digit or space.
            if (string.IsNullOrEmpty(password))
                errors["password"] = "Choose a password.";
            else
            {
                var missing = new List<string>();
                if (password.Length < 6) missing.Add("at least 6 characters");
                if (!password.Any(char.IsLetter)) missing.Add("a letter");
                if (!password.Any(char.IsDigit)) missing.Add("a number");
                if (!password.Any(c => !char.IsLetterOrDigit(c) && !char.IsWhiteSpace(c))) missing.Add("a special character (like ! @ # $ %)");
                if (missing.Count > 0)
                    errors["password"] = "Your password needs " + string.Join(", ", missing) + ".";
            }

            if (!errors.ContainsKey("password") && password != retypePassword)
                errors["retypePassword"] = "The passwords don't match.";

            if (errors.Count > 0)
                return Json(new { ok = false, errors });

            try
            {
                var created = _userManager.Register(new User
                {
                    UserName = userName,
                    Email = email,
                    Password = password,
                    CreateDate = DateTime.Now
                });
                SignIn(created);
                return Json(new { ok = true, userName = created.UserName });
            }
            catch (ArgumentException)
            {
                // someone took the email between the check above and now
                return Json(new { ok = false, errors = new Dictionary<string, string> { ["email"] = "That email is already registered - use Enter to log in." } });
            }
        }

        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            return Redirect("/");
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

            return Redirect("/");
        }

        public IActionResult Help()
        {
            return View(new PasswordResetVm());
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult Help(PasswordResetVm model)
        {
            // this step only asks for the email; the password fields belong to step 2
            ModelState.Remove(nameof(model.NewPassword));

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

            return Redirect("/Account/PasswordResetter");
        }

        public IActionResult PasswordResetter()
        {
            var email = HttpContext.Session.GetString("PasswordResetEmail");
            if (string.IsNullOrEmpty(email))
            {
                return Redirect("/Account/Help");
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
                return Redirect("/Account/Help");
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

            return Redirect("/");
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
