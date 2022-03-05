using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.GATEWAY;

namespace DRAGINWIN.MANAGERS
{
    
   public class VideoManager
    {
        VideoGateway _videoGateway= new VideoGateway();
      
       

        public List<Videos> GetAllVideos()
        {

            List<Videos> videos = _videoGateway.GetAllVideos();

            return videos;
        }
    }
}
