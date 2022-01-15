using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using Microsoft.AspNet.SignalR;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

namespace DRAGINWIN
{
    public class MyHub1 : Hub
    {
        public void Send(string userId,string name,string message,string ChatId)
        {
            Clients.All.addnewMessageToPage(userId, name, message, ChatId);
        }
    }
}