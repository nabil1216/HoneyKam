using DRAGINWIN.ENTITIES;
using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.GATEWAY
{
    public class VideoGateway : ConnectionGateway
    {

        public List<Videos> GetAllVideos()
        {
            try
            {
                Query = @"SELECT   isnull(u.UserName,'') as UserName,isnull(v.Id,0) as Id,
                        isnull(v.Status,0) as  Status,isnull(v.PrimaryStatus,0) as  PrimaryStatus,
                        isnull( v.AutoMute,0) as AutoMute,isnull( v.AutoPlay,0) as AutoPlay , 
                        isnull(v.Title,'') as  Title,ISNULL(v.Link, '') as Link,
                        isnull( v.Rank,0) as  Rank,
                        isnull( v.PrivacyStatus,0) as  PrivacyStatus, 
                        isnull( v.AdminRank,0) as AdminRank
                        FROM         Videos v
                        join Users u
                        on v.UserId=u.UserId";

                Command.CommandText = Query;
                Command.Parameters.Clear();
                Connection.Open();
                Reader = Command.ExecuteReader();
                Videos videos = null;

                List<Videos> videoses = new List<Videos>();
                while (Reader.Read())
                {
                    videos = new Videos()
                    {
                         Id= (int)Reader["Id"],
                        UserId = (int)Reader["UserId"],
                        Status = (int)Reader["Status"],
                        UserName = Reader["UserName"].ToString(),
                        Title = Reader["Title"].ToString(),
                        Link = Reader["Link"].ToString(),
                       
                        PrimaryStatus = (int)Reader["PrimaryStatus"],
                        AutoMute = (int)Reader["AutoMute"],
                        AutoPlay = (int)Reader["AutoPlay"],
                        Rank = (int)Reader["Rank"],
                        PrivacyStatus = (int)Reader["PrivacyStatus"],
                        AdminRank = (int)Reader["AdminRank"]

                       
                        


                    };

                    videoses.Add(videos);
                }
                Reader.Close();
                return videoses;

            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }
    }
}
