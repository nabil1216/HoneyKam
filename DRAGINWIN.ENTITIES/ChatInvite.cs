using System;

namespace DRAGINWIN.ENTITIES
{
    /// <summary>
    /// InvitedUserId may chat in OwnerUserId's profile room. Created when that user opens the owner's
    /// shared invite link (/Profile/{name}?invite=CODE) while signed in.
    /// </summary>
    public class ChatInvite
    {
        public int Id { get; set; }
        public int OwnerUserId { get; set; }
        public int InvitedUserId { get; set; }
        public DateTime CreateDate { get; set; }
    }
}
