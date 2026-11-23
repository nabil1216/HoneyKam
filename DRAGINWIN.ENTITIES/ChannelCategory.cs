namespace DRAGINWIN.ENTITIES
{
    /// <summary>
    /// A tag a channel is filed under (Sports, Entertainment, ...). Kept in the
    /// database so the admin can add/rename/hide categories without a deploy.
    /// </summary>
    public class ChannelCategory
    {
        public int Id { get; set; }
        public string Name { get; set; }
        /// <summary>Display order, lowest first.</summary>
        public int Rank { get; set; }
        /// <summary>Hidden categories can't be picked for new channels but keep existing ones.</summary>
        public bool IsActive { get; set; } = true;
    }
}
