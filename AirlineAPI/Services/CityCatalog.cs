namespace AirlineAPI.Services;

/// <summary>A city the airline can fly to, with the coordinates of its main airport.</summary>
public record CityInfo(string Name,string Country,double Latitude,double Longitude)
{
    /// <summary>Great-circle distance from Istanbul Airport in km (used for the miles earned on this route).</summary>
    public int DistanceFromIstanbulKm=>CityCatalog.DistanceFromIstanbul(Latitude,Longitude);
}

/// <summary>
/// Cities that can be added in Admin &gt; Şehirler. The admin picks from this list and the distance
/// to Istanbul is calculated automatically (so nobody has to type a distance by hand).
/// To support a new city, add one line here.
/// </summary>
public static class CityCatalog
{
    // Istanbul Airport (IST)
    private const double IstanbulLat=41.2753;
    private const double IstanbulLon=28.7519;
    private const double EarthRadiusKm=6371.0;

    public static int DistanceFromIstanbul(double lat,double lon)
    {
        double ToRad(double d)=>d*Math.PI/180.0;
        double dLat=ToRad(lat-IstanbulLat);
        double dLon=ToRad(lon-IstanbulLon);
        double a=Math.Sin(dLat/2)*Math.Sin(dLat/2)+Math.Cos(ToRad(IstanbulLat))*Math.Cos(ToRad(lat))*Math.Sin(dLon/2)*Math.Sin(dLon/2);
        return (int)Math.Round(2*EarthRadiusKm*Math.Asin(Math.Sqrt(a)));
    }
    public static CityInfo? Find(string city)
    {
        return Cities.FirstOrDefault(c=>string.Equals(c.Name,city,StringComparison.OrdinalIgnoreCase));
    }
    public static readonly CityInfo[] Cities=new CityInfo[]
    {
        new("Ankara","Türkiye",40.13,32.99),
        new("Izmir","Türkiye",38.29,27.16),
        new("Antalya","Türkiye",36.90,30.80),
        new("Adana","Türkiye",36.98,35.28),
        new("Bodrum","Türkiye",37.25,27.66),
        new("Trabzon","Türkiye",40.99,39.79),
        new("Dalaman","Türkiye",36.71,28.79),
        new("Gaziantep","Türkiye",36.95,37.48),
        new("Kayseri","Türkiye",38.77,35.49),
        new("Konya","Türkiye",37.98,32.56),
        new("Samsun","Türkiye",41.25,36.57),
        new("Diyarbakır","Türkiye",37.89,40.20),
        new("Erzurum","Türkiye",39.96,41.17),
        new("Van","Türkiye",38.47,43.33),
        new("Malatya","Türkiye",38.44,38.09),
        new("Hatay","Türkiye",36.36,36.28),
        new("Sivas","Türkiye",39.81,36.90),
        new("Denizli","Türkiye",37.79,29.70),
        new("Mardin","Türkiye",37.22,40.63),
        new("Şanlıurfa","Türkiye",37.45,38.90),
        new("Elazığ","Türkiye",38.61,39.29),
        new("Kars","Türkiye",40.56,43.12),
        new("Batman","Türkiye",37.93,41.12),
        new("Nevşehir","Türkiye",38.77,34.53),
        new("Eskişehir","Türkiye",39.78,30.58),
        new("Ordu Giresun","Türkiye",40.97,38.08),
        new("Kastamonu","Türkiye",41.31,33.80),
        new("Londra","Birleşik Krallık",51.47,-0.45),
        new("Manchester","Birleşik Krallık",53.35,-2.27),
        new("Dublin","İrlanda",53.42,-6.27),
        new("Paris","Fransa",49.01,2.55),
        new("Berlin","Almanya",52.37,13.50),
        new("Münih","Almanya",48.35,11.79),
        new("Frankfurt","Almanya",50.03,8.57),
        new("Roma","İtalya",41.80,12.25),
        new("Milano","İtalya",45.63,8.72),
        new("Venedik","İtalya",45.51,12.35),
        new("Amsterdam","Hollanda",52.31,4.76),
        new("Brüksel","Belçika",50.90,4.48),
        new("Madrid","İspanya",40.47,-3.56),
        new("Barselona","İspanya",41.30,2.08),
        new("Lizbon","Portekiz",38.77,-9.13),
        new("Viyana","Avusturya",48.11,16.57),
        new("Zürih","İsviçre",47.46,8.55),
        new("Cenevre","İsviçre",46.24,6.11),
        new("Atina","Yunanistan",37.94,23.94),
        new("Prag","Çekya",50.10,14.26),
        new("Budapeşte","Macaristan",47.44,19.26),
        new("Varşova","Polonya",52.17,20.97),
        new("Kopenhag","Danimarka",55.62,12.65),
        new("Stockholm","İsveç",59.65,17.92),
        new("Oslo","Norveç",60.19,11.10),
        new("Helsinki","Finlandiya",60.32,24.96),
        new("Belgrad","Sırbistan",44.82,20.31),
        new("Bükreş","Romanya",44.57,26.08),
        new("Sofya","Bulgaristan",42.70,23.41),
        new("Zagreb","Hırvatistan",45.74,16.07),
        new("Üsküp","Kuzey Makedonya",41.96,21.62),
        new("Tiran","Arnavutluk",41.41,19.72),
        new("Saraybosna","Bosna-Hersek",43.82,18.33),
        new("Kiev","Ukrayna",50.34,30.89),
        new("Moskova","Rusya",55.97,37.41),
        new("Tiflis","Gürcistan",41.67,44.95),
        new("Bakü","Azerbaycan",40.47,50.05),
        new("Erivan","Ermenistan",40.15,44.40),
        new("Dubai","Birleşik Arap Emirlikleri",25.25,55.36),
        new("Abu Dabi","Birleşik Arap Emirlikleri",24.43,54.65),
        new("Doha","Katar",25.27,51.61),
        new("Riyad","Suudi Arabistan",24.96,46.70),
        new("Cidde","Suudi Arabistan",21.68,39.16),
        new("Kuveyt","Kuveyt",29.23,47.97),
        new("Amman","Ürdün",31.72,35.99),
        new("Beyrut","Lübnan",33.82,35.49),
        new("Bağdat","Irak",33.26,44.23),
        new("Erbil","Irak",36.24,43.96),
        new("Tahran","İran",35.42,51.15),
        new("Kahire","Mısır",30.12,31.41),
        new("Kazablanka","Fas",33.37,-7.59),
        new("Tunus","Tunus",36.85,10.23),
        new("Cezayir","Cezayir",36.69,3.22),
        new("Lagos","Nijerya",6.58,3.32),
        new("Nairobi","Kenya",-1.32,36.93),
        new("Addis Ababa","Etiyopya",8.98,38.80),
        new("Johannesburg","Güney Afrika",-26.14,28.25),
        new("Tokyo","Japonya",35.55,139.78),
        new("Seul","Güney Kore",37.46,126.44),
        new("Pekin","Çin",40.08,116.58),
        new("Şanghay","Çin",31.14,121.81),
        new("Hong Kong","Çin",22.31,113.91),
        new("Taipei","Tayvan",25.08,121.23),
        new("Singapur","Singapur",1.36,103.99),
        new("Bangkok","Tayland",13.69,100.75),
        new("Kuala Lumpur","Malezya",2.75,101.71),
        new("Cakarta","Endonezya",-6.13,106.66),
        new("Manila","Filipinler",14.51,121.02),
        new("Hanoi","Vietnam",21.22,105.81),
        new("Delhi","Hindistan",28.56,77.10),
        new("Mumbai","Hindistan",19.09,72.87),
        new("Karaçi","Pakistan",24.91,67.16),
        new("İslamabad","Pakistan",33.55,72.83),
        new("Daka","Bangladeş",23.84,90.40),
        new("Kolombo","Sri Lanka",7.18,79.88),
        new("Taşkent","Özbekistan",41.26,69.28),
        new("Almatı","Kazakistan",43.35,77.04),
        new("Bişkek","Kırgızistan",43.06,74.48),
        new("New York","ABD",40.64,-73.78),
        new("Los Angeles","ABD",33.94,-118.41),
        new("Washington","ABD",38.95,-77.46),
        new("Chicago","ABD",41.98,-87.90),
        new("San Francisco","ABD",37.62,-122.38),
        new("Miami","ABD",25.79,-80.29),
        new("Boston","ABD",42.36,-71.01),
        new("Atlanta","ABD",33.64,-84.43),
        new("Houston","ABD",29.98,-95.34),
        new("Dallas","ABD",32.90,-97.04),
        new("Seattle","ABD",47.45,-122.31),
        new("Toronto","Kanada",43.68,-79.62),
        new("Montreal","Kanada",45.47,-73.74),
        new("Vancouver","Kanada",49.19,-123.18),
        new("Mexico City","Meksika",19.44,-99.07),
        new("Bogota","Kolombiya",4.70,-74.15),
        new("Lima","Peru",-12.02,-77.11),
        new("Santiago","Şili",-33.39,-70.79),
        new("Sao Paulo","Brezilya",-23.43,-46.47),
        new("Buenos Aires","Arjantin",-34.82,-58.54),
        new("Sidney","Avustralya",-33.94,151.18),
        new("Melbourne","Avustralya",-37.67,144.84)
    };
}
