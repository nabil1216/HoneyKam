using AutoMapper;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.WEB.Models;

namespace DRAGINWIN.WEB.Mappings
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {



            CreateMap<Advertisement, AdvertisementVM>();
            CreateMap<AdvertisementVM, Advertisement>();



            //CreateMap<AttributeVm, Attributes>();
            //CreateMap<Attributes, AttributeVm>();

            //CreateMap<ParentAttributeVm, ParentAttributes>();
            //CreateMap<ParentAttributes, ParentAttributeVm>();


            //CreateMap<LayerSets, LayerSetVm>();
            //CreateMap<LayerSetVm, LayerSets>();

            //CreateMap<Merchant, MerchantVm>();
            //CreateMap<MerchantVm, Merchant>();

            //CreateMap<SellerApproval, SellerApprovalVm>();
            //CreateMap<SellerApprovalVm, SellerApproval>();

            //CreateMap<Notice, NoticetVm>();
            //CreateMap<NoticetVm, Notice>();

            //CreateMap<AdminList, AdminListVm>();
            //CreateMap<AdminListVm, AdminList>();

            //CreateMap<MessageCharge, MessageChargeVm>().ReverseMap();
            //CreateMap<PayThreshold, PayThresholdVm>().ReverseMap();
            //CreateMap<FreeSMS, FreeSMSVm>().ReverseMap();


            //CreateMap<Employee, EmployeeVm>().ReverseMap();
            //CreateMap<Employer, EmployerVm>().ReverseMap();

            //CreateMap<MainCategory, MainCategoryVm>().ReverseMap();
            //CreateMap<FirstSubCategory, FirstSubCategoryVm>().ReverseMap();
            //CreateMap<SecondSubCategory, SecondSubCategoryVm>().ReverseMap();
            //CreateMap<HireCategory, HireCategoryVm>().ReverseMap();


            //CreateMap<User, UserListVm>().ReverseMap();
            //CreateMap<Seller, SellerVm>().ReverseMap();


            //CreateMap<Commission, CommissionVM>().ReverseMap();
            //CreateMap<UnitType, UnitTypeVm>().ReverseMap();
            //CreateMap<MachineType, MachineTypeVm>().ReverseMap();
        }
    }
}
