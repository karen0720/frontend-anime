import { useEffect, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:8000';

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [category, setCategory] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // LOGIN
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [user, setUser] = useState(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Cargar productos
  useEffect(() => {
    fetch(`${API_URL}/products`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('No se pudieron cargar los productos');
        }

        return response.json();
      })
      .then((data) => {
        setProducts(data.products || []);
        setCategories(data.categories || []);
      })
      .catch((err) => {
        console.error(err);
        setError('No pudimos conectar con el servidor.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await fetch(`${API_URL}/customer/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Correo o contraseña incorrectos');
      }

      // Guardamos el token
      localStorage.setItem('token', data.token);

      // Guardamos los datos básicos del usuario
      setUser({
        id: data.id,
        email: email,
      });

      // Limpiamos formulario
      setEmail('');
      setPassword('');
      setShowLogin(false);

      alert('¡Inicio de sesión exitoso!');

    } catch (err) {
      console.error(err);
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  // Cerrar sesión
  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const filteredProducts =
    category === 'todos'
      ? products
      : products.filter((product) => product.type === category);

  return (
    <div className="anime-store">

      {/* NAVBAR */}
      <header className="navbar">

        <div className="logo">
          <span>✦</span> Anime Store
        </div>

        <nav>
          <button>Inicio</button>
          <button>Catálogo</button>
          <button>❤️ Favoritos</button>
          <button>🛒 Carrito</button>

          {user ? (
            <>
              <span className="user-info">
                👤 {user.email}
              </span>

              <button onClick={handleLogout}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <button onClick={() => setShowLogin(true)}>
              👤 Iniciar sesión
            </button>
          )}
        </nav>

      </header>


      {/* FORMULARIO LOGIN */}

      {showLogin && (
        <div className="login-overlay">

          <div className="login-box">

            <button
              className="close-login"
              onClick={() => setShowLogin(false)}
            >
              ✕
            </button>

            <p className="hero-small">
              ANIME STORE
            </p>

            <h2>Iniciar sesión</h2>

            <p>
              Ingresa a tu cuenta para continuar.
            </p>

            {loginError && (
              <div className="login-error">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin}>

              <label>
                Correo electrónico
              </label>

              <input
                type="email"
                placeholder="karen@test.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>
                Contraseña
              </label>

              <input
                type="password"
                placeholder="123456"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="submit"
                className="login-button"
                disabled={loginLoading}
              >
                {loginLoading
                  ? 'Ingresando...'
                  : 'Iniciar sesión'}
              </button>

            </form>

          </div>

        </div>
      )}


      {/* HERO */}

      <section className="hero-section">

        <div className="hero-content">

          <p className="hero-small">
            BIENVENIDO A ANIME STORE
          </p>

          <h1>
            Encuentra tu
            <span> personaje favorito</span>
          </h1>

          <p className="hero-description">
            Descubre figuras, coleccionables y productos inspirados
            en los mejores animes.
          </p>

          <button className="hero-button">
            Explorar catálogo
          </button>

        </div>

        <div className="hero-decoration">
          ✦
        </div>

      </section>


      {/* CATALOGO */}

      <main className="catalog">

        <div className="catalog-header">

          <div>

            <p className="section-label">
              COLECCIÓN
            </p>

            <h2>
              Nuestros productos
            </h2>

            <p>
              Encuentra el producto perfecto para tu colección.
            </p>

          </div>

        </div>


        {/* CATEGORIAS */}

        <div className="categories">

          <button
            className={category === 'todos' ? 'active' : ''}
            onClick={() => setCategory('todos')}
          >
            Todos
          </button>

          {categories.map((item) => (

            <button
              key={item}
              className={category === item ? 'active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>

          ))}

        </div>


        {/* PRODUCTOS */}

        {loading && (
          <div className="message">
            Cargando productos...
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {!loading && !error && (

          <div className="products-grid">

            {filteredProducts.map((product) => (

              <article
                className="product-card"
                key={product._id}
              >

                <div className="product-image-container">

                  <img
                    src={product.banner}
                    alt={product.name}
                    className="product-image"
                  />

                  {!product.available && (
                    <span className="unavailable">
                      No disponible
                    </span>
                  )}

                </div>

                <div className="product-info">

                  <span className="product-category">
                    {product.type}
                  </span>

                  <h3>
                    {product.name}
                  </h3>

                  <p>
                    {product.desc}
                  </p>

                  <div className="product-footer">

                    <strong>
                      ${product.price.toLocaleString('es-CO')}
                    </strong>

                    <button
                      className="cart-button"
                      disabled={!product.available}
                    >
                      🛒
                    </button>

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

        {!loading &&
          !error &&
          filteredProducts.length === 0 && (

            <div className="message">
              No hay productos en esta categoría.
            </div>

          )}

      </main>


      {/* FOOTER */}

      <footer>

        <p>
          ✦ Anime Store
        </p>

        <span>
          Tu colección comienza aquí.
        </span>

      </footer>

    </div>
  );
}

export default App;