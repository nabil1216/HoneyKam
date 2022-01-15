using AutoMapper;
using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using DRAGINWIN.Middlewares;
using DRAGINWIN.Models;
using DRAGINWIN.Service;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Mail;
using System.Web;
using System.Web.Mvc;
using System.Web.UI;

namespace draginwin.Controllers
{
    
    public class NicoAccountController : Controller
    {
        static private string resultMsg;
        static private string codeMsg;
        static private string userEmailAdd;

        static private int isPasswordUpdated;


        public IUserManager _userService;
        public IPlayManager _playManager;


   
        public NicoAccountController(IUserManager userService,IPlayManager playManager)
        {
            _userService = userService;
            _playManager = playManager;
        }

        // GET: Login
        [NonAction]
        public ActionResult Login()
        { 

            if (isPasswordUpdated == 11)
            {
                ViewBag.message = "PasswordUpdated";
                isPasswordUpdated = -1;

              
            }
            else if (isPasswordUpdated == 22)
            {
                ViewBag.message = "NoPasswordUpdated";
                isPasswordUpdated = -1;
            }

            return View();
        }


        [HttpPost]

        public JsonResult UserLogin(UserModel employeeData)
        {
            

            if (ModelState.IsValid)
            {
                User u = Mapper.Map<User>(employeeData);

                User p = _userService.Login(u);
                if (p == null)
                {
                    if (employeeData.Email == "admin" && employeeData.Password == "admin")
                    {
                        Session["admin"] = "Admin";
                        Session["UserId"] = 1;

                        return Json(2, JsonRequestBehavior.AllowGet);

                    }
                    else
                    {
                        ViewBag.LoginStatus = "Wrong Email Password !!!";
                        return Json(0, JsonRequestBehavior.AllowGet);
                    }

                }
                else
                {
                    Session["admin"] = "";
 
                    Session["UserId"] = p.UserId;
                    Session["UserName"] = p.UserName;

                    return Json(1, JsonRequestBehavior.AllowGet);
                }
            }
            else
            {
                return Json(0, JsonRequestBehavior.AllowGet);
            } 
            
        }


        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Login(UserModel v)
        {

            if (ModelState.IsValid)
            {
                User u = Mapper.Map<User>(v);

                User p = _userService.Login(u);
                if (p == null)
                {
                    if (v.Email == "admin" && v.Password == "admin")
                    {
                        Session["admin"] = "Admin";
                        Session["UserId"] = 1;

                        return RedirectToAction("AdminProfile", "user");

                    }
                    else
                    {
                        ViewBag.LoginStatus = "Wrong Email Password !!!";
                        return View();
                    }

                }
                else
                {
                    Session["admin"] = "";

                    //Chat c = new Chat();
                    //c.Message = "HI";
                    //c.CreateDate = DateTime.Now;
                    //c.UserId = p.UserId;

                    //bool k = _playManager.Insert(c);

                    Session["UserId"] = p.UserId;
                    Session["UserName"] = p.UserName;

                    return RedirectToAction("Play", "NicoHome");
                }
            }
            else
            {
                return View();
            }



        }


        public ActionResult Logout()
        {
            Session["admin"] = "";

            Session["UserId"] = "";
            return RedirectToAction("Play", "NicoHome");
        }
        [NonAction]

        public ActionResult Registration()
        {
            return View();
        }


        public ActionResult Instructions()
        {
            return View();
        }


        public ActionResult Privacy()
        {
            return View();
        }


        public ActionResult Terms()
        {
            return View();
        }




        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Registration(RegistrationViewModel v)
        {

            if (ModelState.IsValid)
            {
                if (_userService.GetUniqueEmail(v.Email))
                {
                    User u = Mapper.Map<User>(v);

                    _userService.Insert(u);
                    ModelState.Clear();

                    return RedirectToAction("Login", "NicoAccount");
                }
                else
                {
                    ViewBag.unique = "Already This Email Exits";
                }

            }

            return View();


        }



        [HttpPost]
        public JsonResult UserRegistration(RegistrationViewModel v)
        { 
            if (ModelState.IsValid)
            {
                if (_userService.GetUniqueEmail(v.Email))
                {
                    if (_userService.GetUniqueUsername(v.UserName))
                    {
                        User u = Mapper.Map<User>(v);

                        u.DOB = "";

                        _userService.Insert(u);
                        ModelState.Clear();

                        User user = _userService.GetAllUser().Find(x => x.Email == v.Email);

                        string source = System.Web.HttpContext.Current.Server.MapPath("~/Images/avatar.png");
                        string dest = System.Web.HttpContext.Current.Server.MapPath("~/Images/ProfileImage/" + user.UserId + ".jpeg");

                        System.IO.File.Copy(source, dest);


                        Session["UserId"] = user.UserId;
                        Session["UserName"] = user.UserName;

                        return Json(user, JsonRequestBehavior.AllowGet);
                    }
                    else
                    {
                        return Json(1, JsonRequestBehavior.AllowGet);
                    }
                }
                else
                {
                    return Json(0, JsonRequestBehavior.AllowGet);
                }

            }

           return Json(2, JsonRequestBehavior.AllowGet);
        }



        [HttpPost]
        public JsonResult UserUpdate(RegistrationViewModel v)
        {
        
                User u = Mapper.Map<User>(v);
 
                _userService.Update(u);
                ModelState.Clear();

                return Json(1, JsonRequestBehavior.AllowGet);

        }


        // GET: Login



        //[NoDirectAccess]
        public ActionResult Help()
        {
            return View();
        }

        //[NoDirectAccess]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Help(UserModel model)
        {
            ModelState["Email"].Errors.Clear();
            ModelState["Password"].Errors.Clear();
            
            if (ModelState.IsValid)
            {
                User loginCred = Mapper.Map<User>(model);
                string result = "";
                Random r = new Random();
                int randNum = r.Next(1000000);
                string code = randNum.ToString("D6");

                var isVerified = _userService.VerifyEmail(model.Email);

                if (isVerified == 1)
                {

                    try
                    {

                        //var senderEmail = new MailAddress("mostak@mindfork.tech", "Mindfork Tech Ltd.");
                        //var senderEmail = new MailAddress("shammobangladesh@gmail.com", "DragInWin");

                        var senderEmail = new MailAddress("DragInWin@gmail.com", "DragInWin");
                        var receiverEmail = new MailAddress(model.Email, "Receiver");
                        //var password = "mos3800tak1114.";
                        //var password = "Mindfork#123";
                        var password = "DIWrox!247";

                        var sub = "Password Reset code";
                        var body = "Enter this code : " + code;
                        var smtp = new SmtpClient
                        {
                            //Host = "mail.mindfork.tech",
                            Host = "relay-hosting.secureserver.net",   //-- Donot change.
                          //Host = "smtp.gmail.com",
                            Port = 25,
                            EnableSsl = false,
                            //EnableSsl = true,
                            //DeliveryMethod = SmtpDeliveryMethod.Network,
                            UseDefaultCredentials = true,
                            Credentials = new NetworkCredential(senderEmail.Address, password),
                        
                        };
                        using (var mess = new MailMessage(senderEmail, receiverEmail)
                        {
                            Subject = sub,
                            Body = body
                        })
                        {
                            smtp.Send(mess);
                        }

                        resultMsg = "success";
                        codeMsg = code;
                        userEmailAdd = model.Email;
                    }
                    catch (Exception ex)
                    {
                        result = ex.ToString();
                    }


                    return RedirectToAction("PasswordResetter", "NicoAccount");
                }
                else
                {
                    ViewBag.result = "Fail";
                }

            }
            return View(model);
        }


      //  [NoDirectAccess]
        public ActionResult PasswordResetter()
        {
            ViewBag.result = resultMsg;
            ViewBag.code = codeMsg;
            ViewBag.email = userEmailAdd;
            resultMsg = "";
            codeMsg = "";
            userEmailAdd = "";
            return View();
        }

       // [NoDirectAccess]
        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult PasswordResetter(UserModel model)
        {
            User user = Mapper.Map<User>(model);

            user.Password = model.ConfirmPassword;
            var isSaved = _userService.UpdatePassword(user);



            if (isSaved == 1)
            {
                isPasswordUpdated = 11;
            }
            else
            {
                isPasswordUpdated = 22;
            }

            return RedirectToAction("Play");
        }



    }
}