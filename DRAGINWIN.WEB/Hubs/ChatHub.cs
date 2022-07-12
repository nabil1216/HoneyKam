using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Threading.Tasks;

namespace DRAGINWIN.WEB.Hubs
{
    public class ChatHub : Hub
    {
        protected readonly ChatManager _chatManager = new ChatManager();
        protected readonly UserManager _userManager = new UserManager();
        public async Task SendMessage(string userId, string message)
        {
            var user = await _userManager.GetUserByIdAsync(Convert.ToInt32(userId));
            await _chatManager.InsertChatAsync(new Chat()
            {
                UserId = user.UserId,
                Message = message
            });
            await Clients.All.SendAsync("ReceiveMessage", userId, user.UserName, message);
        }
    }
}
