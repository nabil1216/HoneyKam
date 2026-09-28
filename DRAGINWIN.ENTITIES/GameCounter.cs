using System;

namespace DRAGINWIN.ENTITIES
{
    // Single-row table (Id is always 1) holding the site-wide, shared turn
    // counter the win schedule runs on. Nico: "the counter... is a total
    // counter not individual" - every submitted turn, by every player
    // (logged in or anonymous), advances the SAME sequence. Whoever's turn
    // lands on a winning number in that shared sequence wins, not whoever
    // happens to be on their own personal Nth play.
    public class GameCounter
    {
        public int Id { get; set; }
        public long TotalPlays { get; set; }
    }
}
