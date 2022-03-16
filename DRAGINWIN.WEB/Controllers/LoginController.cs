using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using AutoMapper;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB.Models;

namespace DRAGINWIN.WEB.Controllers
{
    public class LoginController : Controller
    {
        private readonly IMapper _mapper;

        private readonly IHttpClientFactory _clientFactory;
        UserManager _userManager= new UserManager();
        // GET: LoginController
        public LoginController(IMapper mapper, IHttpClientFactory httpClientFactory)
        {
            _mapper = mapper;
            _clientFactory = httpClientFactory;

        }

        // GET: LoginController/Details/5
       

        // POST: LoginController/Create
       

        // GET: LoginController/Edit/5
      

        // POST: LoginController/Edit/5
       

        // GET: LoginController/Delete/5
       

        // POST: LoginController/Delete/5
       

        
    }
}
