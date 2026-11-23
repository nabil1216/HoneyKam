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
        private readonly UserManager _userManager;
        private readonly ChatInviteManager _inviteManager;
        private const int MaxMessageLength = 200;

        public ChatHub(ChatManager chatManager, UserManager userManager, ChatInviteManager inviteManager)
        {
            _chatManager = chatManager;
            _userManager = userManager;
            _inviteManager = inviteManager;
        }

        private static string RoomGroup(int roomUserId) => $"room-{roomUserId}";

        // A public profile's own chat room: the connection joins it to get that room's live
        // messages (and only that room's - the home page chat keeps using SendMessage/ReceiveMessage).
        public async Task JoinRoom(int roomUserId)
        {
            // only people holding the owner's shared link may listen in
            var http = Context.GetHttpContext();
            var owner = _userManager.GetUserById(roomUserId);
            if (owner == null || http == null
                || !_inviteManager.CanView(owner, http.Session.GetLoginUser()?.UserId, http.Session.GetString(ChatInviteManager.SessionKey(roomUserId))))
            {
                return;
            }
            await Groups.AddToGroupAsync(Context.ConnectionId, RoomGroup(roomUserId));
        }

        // Same rule as SendMessage: identity comes from the connection's session, never from the client.
        public async Task SendRoomMessage(int roomUserId, string message)
        {
            var user = Context.GetHttpContext()?.Session.GetLoginUser();
            message = message?.Trim();
            if (user == null || string.IsNullOrEmpty(message) || message.Length > MaxMessageLength
                || _userManager.GetUserById(roomUserId) == null
                || !_inviteManager.CanChat(roomUserId, user.UserId)) // only the owner and invited people post
            {
                return;
            }

            _chatManager.Add(new Chat()
            {
                UserId = user.UserId,
                Message = message,
                CreateDate = DateTime.Now,
                RoomUserId = roomUserId
            });
            await Clients.Group(RoomGroup(roomUserId))
                .SendAsync("ReceiveRoomMessage", roomUserId, user.UserId, user.UserName, message);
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
