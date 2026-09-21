using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Threading.Tasks;

namespace DRAGINWIN.WEB.Hubs
{
    public class ChatHub : Hub
    {
        private readonly ChatManager _chatManager;

        public ChatHub(ChatManager chatManager)
        {
            _chatManager = chatManager;
        }

        // The userId the client used to pass here was trusted with no
        // verification at all - anyone could attribute a message to any
        // other user just by sending a different id (also explains a real
        // bug report: a stale client-side userId after switching accounts
        // without a hard refresh made messages show up under the wrong
        // name). Identity now comes from the connection's own session,
        // never from client input.
        public async Task SendMessage(string message)
        {
            var user = Context.GetHttpContext()?.Session.GetLoginUser();
            if (user == null)
            {
                return;
            }

            _chatManager.Add(new Chat()
            {
                UserId = user.UserId,
                Message = message,
                CreateDate = DateTime.Now
            });
            await Clients.All.SendAsync("ReceiveMessage", user.UserId.ToString(), user.UserName, message);
        }
    }
}
