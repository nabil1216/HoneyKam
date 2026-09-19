using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
   public class AdvertisementManager:Manager<Advertisement>
    {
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
            return Update(advertisement) ? 1 : 0;
        }

        public bool DeleteById(int id)
        {
            var ad = GetFirstOrDefault(x => x.Id == id);
            return ad != null && Delete(ad);
        }
    }
}
