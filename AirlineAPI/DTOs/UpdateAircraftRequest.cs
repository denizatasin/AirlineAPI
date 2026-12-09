using System.ComponentModel.DataAnnotations;
namespace AirlineAPI.DTOs;

public class UpdateAircraftRequest
{
    [Required(ErrorMessage ="Üretici seçilmeli.")]
    public string Manufacturer{get;set;}="";
    [Required(ErrorMessage ="Model seçilmeli.")]
    public string Model{get;set;}="";
    [Required(ErrorMessage ="Kapasite girilmeli.")]
    [Range(50,800,ErrorMessage ="Kapasite 50 ile 800 arasında olmalı.")]
    public int Capacity{get;set;}
    [Required(ErrorMessage ="Kuyruk numarası girilmeli.")]
    [RegularExpression(@"^[A-Z]{1,2}-[A-Z]{3}$",ErrorMessage ="Kuyruk numarası geçerli biçimde olmalı (örn. TC-JDM). Sadece A-Z harfleri kullanılabilir; Ö, Ç, Ş gibi Türkçe harfler kullanılamaz.")]
    public string TailNumber{get;set;}="";
}