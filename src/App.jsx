import { useState, useEffect } from 'react'
import { FaShoppingCart, FaWhatsapp, FaInstagram, FaSearch, FaArrowLeft, FaChevronDown } from 'react-icons/fa';
import './App.css'

const SHEET_ID = '1B2okZguMR8gtWnc5YuTAxeuHGS1bpML9dZi-lJWo_no';
const SHEET_NAME = 'PRODUCTOS';

function App() {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState('Todos');
  const [view, setView] = useState('home'); // 'home', 'cart', 'detail'
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeFaq, setActiveFaq] = useState(null); // Para el acordeón

  // 1. CARGAR DATOS DE GOOGLE SHEETS
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${SHEET_NAME}`);
        const text = await res.text();
        const json = JSON.parse(text.substring(47).slice(0, -2));
        
        const data = json.table.rows.map(row => ({
          id: row.c[0]?.v || 'ID-'+Math.random(),
          name: row.c[1]?.v || 'Producto',
          desc: row.c[2]?.v || '',
          price: row.c[3]?.v || 0,
          image: row.c[4]?.v || 'https://via.placeholder.com/300',
          stock: row.c[5]?.v || 0,
          cat: row.c[6]?.v || 'Otros'
        }));
        setInventory(data);
        setFilteredInventory(data);
        setLoading(false);
      } catch (error) {
        console.error("Error cargando productos:", error);
      }
    };
    fetchProducts();
  }, []);

  // 2. FILTROS (Buscador y Categoría)
  useEffect(() => {
    let result = inventory;
    if (category !== 'Todos') {
      result = result.filter(p => p.cat === category);
    }
    if (searchTerm !== '') {
      result = result.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    setFilteredInventory(result);
  }, [category, searchTerm, inventory]);

  // 3. FUNCIONES DEL CARRITO
  const addToCart = (product) => {
    const exists = cart.find(x => x.id === product.id);
    if (exists) {
      if (exists.qty < product.stock) {
        setCart(cart.map(x => x.id === product.id ? { ...x, qty: x.qty + 1 } : x));
      } else {
        alert("⚠️ Stock máximo alcanzado");
      }
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  const changeQty = (id, delta) => {
    const currentItem = cart.find(x => x.id === id);
    const originalItem = inventory.find(x => x.id === id);
    
    if (delta > 0 && currentItem.qty >= originalItem.stock) {
      alert("⚠️ No hay más stock");
      return;
    }

    const newCart = cart.map(item => 
      item.id === id ? { ...item, qty: item.qty + delta } : item
    ).filter(item => item.qty > 0);
    
    setCart(newCart);
  };

  const totalCart = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);

  // 4. CHECKOUT WHATSAPP
  const checkout = (method, invoice) => {
    if (cart.length === 0) return alert("Carrito vacío");
    let msg = `Hola Ángel Barber, pedido Web:%0A%0A`;
    cart.forEach(i => { msg += `▪️ ${i.qty}x ${i.name} - $${i.price * i.qty}%0A`; });
    msg += `%0A💰 *TOTAL: $${totalCart}*`;
    msg += `%0A💳 *Pago:* ${method}`;
    if (invoice) msg += `%0A📄 *SOLICITO COMPROBANTE*`;
    window.open(`https://wa.me/5491160021640?text=${msg}`, '_blank');
  };

  // --- VISTAS ---

  if (view === 'cart') {
    return (
      <div className="full-page">
        <div className="page-header">
          <button onClick={() => setView('home')} className="back-btn"><FaArrowLeft/> Volver</button>
          <span>Tu Pedido</span>
        </div>
        <div className="cart-content">
          {cart.map(item => (
            <div key={item.id} className="cart-item">
              <div>
                <strong>{item.name}</strong><br/>
                <span className="gold-text">${item.price}</span>
              </div>
              <div className="qty-controls">
                <button onClick={() => changeQty(item.id, -1)}>-</button>
                <span>{item.qty}</span>
                <button onClick={() => changeQty(item.id, 1)}>+</button>
              </div>
            </div>
          ))}
          {cart.length > 0 ? (
            <div className="cart-summary">
              <div className="total-row">
                <span>Total:</span>
                <h2>${totalCart}</h2>
              </div>
              <button onClick={() => checkout('Efectivo', false)} className="btn-main"><FaWhatsapp/> PEDIR (EFECTIVO)</button>
              <button onClick={() => checkout('Transferencia', false)} className="btn-sec"><FaWhatsapp/> PEDIR (TRANSFERENCIA)</button>
            </div>
          ) : <p className="empty-msg">Tu carrito está vacío 🛒</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header>
        <div className="promo">🚀 ENVÍOS GRATIS > $200.000</div>
        <div className="header-inner">
          <div className="brand">
            <h1>ÁNGEL BARBER</h1>
          </div>
          <div className="icons">
            <div className="cart-icon" onClick={() => setView('cart')}>
              <FaShoppingCart />
              {totalItems > 0 && <span className="badge">{totalItems}</span>}
            </div>
          </div>
        </div>
        <div className="search-bar">
          <FaSearch className="search-icon"/>
          <input 
            type="text" 
            placeholder="¿Qué buscas?" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <div className="category-scroll">
        {['Todos', ...new Set(inventory.map(p => p.cat))].map(cat => (
          <button 
            key={cat} 
            className={`cat-btn ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >{cat}</button>
        ))}
      </div>

      <div className="product-grid">
        {loading ? <p>Cargando productos...</p> : filteredInventory.map(p => (
          <div key={p.id} className="card">
            <img src={p.image} alt={p.name} />
            <div className="card-info">
              <h3>{p.name}</h3>
              <p className="price">${p.price}</p>
              <button 
                className="btn-add" 
                disabled={p.stock <= 0}
                onClick={() => addToCart(p)}
              >
                {p.stock > 0 ? 'AGREGAR' : 'AGOTADO'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <footer>
        <h3>PREGUNTAS FRECUENTES</h3>
        <div className="faq-section">
          {['¿Cómo pido?', '¿Envíos?', '¿Pagos?'].map((q, idx) => (
            <div key={idx} className="faq-item" onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}>
              <div className="faq-question">
                {q} <FaChevronDown className={activeFaq === idx ? 'rotate' : ''}/>
              </div>
              {activeFaq === idx && <div className="faq-answer">Contáctanos por WhatsApp para más detalles.</div>}
            </div>
          ))}
        </div>
        <p className="copyright">© 2026 Ángel Barber</p>
      </footer>
    </div>
  )
}

export default App