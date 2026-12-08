// Sayfanın en üstünde duran "geri" butonu.
// text: butonda yazacak yazı, onClick: basılınca çalışacak fonksiyon
function BackButton({ text, onClick }) {
  return (
    <button className="back-link" onClick={onClick}>
      {text}
    </button>
  )
}

export default BackButton