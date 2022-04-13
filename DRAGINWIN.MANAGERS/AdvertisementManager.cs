using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;
using DRAGINWIN.GATEWAY;

namespace DRAGINWIN.MANAGERS
{
   public class AdvertisementManager:Manager<Advertisement>
    {
        Advertisement advertisement= new Advertisement();
        private AdvertisementRepository _advertisementRepository;

        public int save(Advertisement model)
        {
            Advertisement modelCheck = GetFirstOrDefault(x => x.ProductInfo == model.ProductInfo);
            if (modelCheck != null)
            {
                return -1;
            }
            else
            {
                bool rspn = Add(model);
                return rspn == true ? 1 : 0;
            }
        }


        public AdvertisementManager(IRepository<Advertisement> repository) : base(repository)
        {
        }

        public int updateAdvertisement(Advertisement advertisement)
        {
            throw new NotImplementedException();
        }
    }
}
