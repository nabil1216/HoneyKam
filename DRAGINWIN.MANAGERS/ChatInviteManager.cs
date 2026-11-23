using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class ChatInviteManager : Manager<ChatInvite>
    {
        public ChatInviteManager(IRepository<ChatInvite> repository) : base(repository)
        {
        }

        /// <summary>Where a visitor's valid invite code is remembered for their browser session.</summary>
        public static string SessionKey(int ownerUserId) => $"chat-invite-{ownerUserId}";

        /// <summary>
        /// A profile can only be opened by its owner and by people holding the owner's shared link:
        /// the code from the link (kept in their session) or an invite recorded when they signed in.
        /// </summary>
        public bool CanView(User owner, int? viewerUserId, string sessionCode)
        {
            if (owner == null) return false;
            if (viewerUserId == owner.UserId) return true;
            if (!string.IsNullOrEmpty(owner.ChatInviteCode) && sessionCode == owner.ChatInviteCode) return true;
            return viewerUserId != null
                && GetFirstOrDefault(i => i.OwnerUserId == owner.UserId && i.InvitedUserId == viewerUserId.Value) != null;
        }

        /// <summary>The room's owner may always chat in it; anyone else needs an invite.</summary>
        public bool CanChat(int roomUserId, int userId)
        {
            return userId == roomUserId
                || GetFirstOrDefault(i => i.OwnerUserId == roomUserId && i.InvitedUserId == userId) != null;
        }
    }
}
