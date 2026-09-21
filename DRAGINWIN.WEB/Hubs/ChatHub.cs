using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB;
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
        // other user just by sending a different id. Identity now comes
        // from the connection's own session, never from client input.
        //
        // Context.GetHttpContext().Session is captured once at this
        // connection's WebSocket handshake and won't reflect a login that
        // happens later on the same browser without this specific
        // connection being torn down and reopened - a normal login already
        // does that (clickLoginButton() calls location.reload()), and the
        // client also forces a fresh reconnect on tab refocus (see
        // App.jsx) to cover a tab left open from an earlier session.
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
