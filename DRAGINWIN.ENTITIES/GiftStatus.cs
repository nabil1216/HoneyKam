namespace DRAGINWIN.ENTITIES
{
    // Nico's spec (Doc #2 pg 5): "Actions include: Barter, Claimed (info
    // sent), Unclaimed (default), Used (Picked Up or Received)."
    // Unclaimed = 1 to match the value every existing Play row already has
    // (GiftStatus was previously always set to the literal 1 on creation,
    // with nothing else ever reading or changing it) - so existing wins
    // correctly show as Unclaimed rather than silently becoming Claimed.
    public enum GiftStatus
    {
        Unclaimed = 1,
        Claimed = 2,
        Used = 3,
        Barter = 4
    }
}
