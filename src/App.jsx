import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:8000';

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [category, setCategory] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showLogin, setShowLogin] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  const [loginError, setLoginError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [user, setUser] = useState(null);

  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const [showCart, setShowCart] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);

  const [shoppingLoading, setShoppingLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const token = localStorage.getItem('token');

  const filteredProducts =
    category === 'todos'
      ? products
      : products.filter((product) => product.type === category);

  const cartCount = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + Number(item.unit || 0),
        0
      ),
    [cart]
  );

  const isFavorite = (productId) =>
    wishlist.some(
      (item) => String(item._id) === String(productId)
    );

  // --------------------------------------------------
  // PRODUCTOS
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SESIÓN
  // --------------------------------------------------

  useEffect(() => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      return;
    }

    loadUserData(savedToken);
  }, []);
  useEffect(() => {
  if (!actionMessage) return;

  const timer = setTimeout(() => {
    setActionMessage('');
  }, 2500);

  return () => clearTimeout(timer);
}, [actionMessage]);
  useEffect(() => {
    if (!actionMessage) return;

    const timer = setTimeout(() => {
      setActionMessage('');
    }, 2500);

    return () => clearTimeout(timer);
  }, [actionMessage]);
  const handleUnauthorized = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCart([]);
    setWishlist([]);
    setShowCart(false);
    setShowWishlist(false);
  };

  const loadUserData = async (savedToken = token) => {
    if (!savedToken) {
      return;
    }

    try {
      setShoppingLoading(true);

      const headers = {
        Authorization: `Bearer ${savedToken}`,
      };

      const [profileResponse, shoppingResponse] =
        await Promise.all([
          fetch(`${API_URL}/customer/profile`, {
            headers,
          }),
          fetch(`${API_URL}/customer/shopping-details`, {
            headers,
          }),
        ]);

      if (
        profileResponse.status === 401 ||
        shoppingResponse.status === 401
      ) {
        handleUnauthorized();
        return;
      }

      if (!profileResponse.ok || !shoppingResponse.ok) {
        throw new Error('No se pudo cargar la información del usuario');
      }

      const profile = await profileResponse.json();
      const shopping = await shoppingResponse.json();

      setUser({
        id: profile._id,
        email: profile.email,
      });

      setCart(shopping.cart || []);
      setWishlist(shopping.wishlist || []);
    } catch (err) {
      console.error(err);
      handleUnauthorized();
    } finally {
      setShoppingLoading(false);
    }
  };

  // --------------------------------------------------
  // REGISTRO / LOGIN
  // --------------------------------------------------

  const handleAuth = async (e) => {
    e.preventDefault();

    setLoginError('');
    setActionMessage('');
    setAuthLoading(true);

    try {
      const isRegister = authMode === 'register';

      const endpoint = isRegister
        ? `${API_URL}/customer/signup`
        : `${API_URL}/customer/login`;

      const body = isRegister
        ? {
            email,
            password,
            phone,
          }
        : {
            email,
            password,
          };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            (isRegister
              ? 'No se pudo crear la cuenta'
              : 'Correo o contraseña incorrectos')
        );
      }

      if (!data.token) {
        throw new Error('El servidor no devolvió un token');
      }

      localStorage.setItem('token', data.token);

      setUser({
        id: data.id,
        email,
      });

      setEmail('');
      setPassword('');
      setPhone('');
      setShowLogin(false);

      await loadUserData(data.token);

      setActionMessage(
        isRegister
          ? '¡Cuenta creada correctamente!'
          : '¡Inicio de sesión exitoso!'
      );
    } catch (err) {
      console.error(err);
      setLoginError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    handleUnauthorized();
    setActionMessage('Sesión cerrada correctamente');
  };

  // --------------------------------------------------
  // CARRITO
  // --------------------------------------------------

  const updateCart = async (product, qty) => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      setShowLogin(true);
      return;
    }

    if (qty <= 0) {
      await removeFromCart(product._id);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/customer/cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${savedToken}`,
        },
        body: JSON.stringify({
          product,
          qty,
        }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        setShowLogin(true);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'No se pudo actualizar el carrito'
        );
      }

      setCart(Array.isArray(data) ? data : (data.data || data.cart || []));
      setActionMessage('Carrito actualizado');
    } catch (err) {
      console.error(err);
      setActionMessage(err.message);
    }
  };

  const addToCart = async (product) => {
    await updateCart(product, 1);
  };

  const removeFromCart = async (productId) => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      setShowLogin(true);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/customer/cart/${productId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        setShowLogin(true);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'No se pudo eliminar el producto'
        );
      }

      setCart(Array.isArray(data) ? data : (data.data || data.cart || []));
      setActionMessage('Producto eliminado del carrito');
    } catch (err) {
      console.error(err);
      setActionMessage(err.message);
    }
  };

  // --------------------------------------------------
  // FAVORITOS
  // --------------------------------------------------

  const toggleWishlist = async (product) => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      setShowLogin(true);
      return;
    }

    try {
      const favorite = isFavorite(product._id);

      const response = await fetch(
        favorite
          ? `${API_URL}/customer/wishlist/${product._id}`
          : `${API_URL}/customer/wishlist`,
        {
          method: favorite ? 'DELETE' : 'POST',
          headers: {
            ...(favorite
              ? {}
              : {
                  'Content-Type': 'application/json',
                }),
            Authorization: `Bearer ${savedToken}`,
          },
          ...(favorite
            ? {}
            : {
                body: JSON.stringify({
                  product,
                }),
              }),
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        setShowLogin(true);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'No se pudo actualizar favoritos'
        );
      }

      setWishlist(Array.isArray(data) ? data : (data.data || data.wishlist || []));

      setActionMessage(
        favorite
          ? 'Producto eliminado de favoritos'
          : 'Producto agregado a favoritos'
      );
    } catch (err) {
      console.error(err);
      setActionMessage(err.message);
    }
  };

  // --------------------------------------------------
  // NAVEGACIÓN
  // --------------------------------------------------

  const goToCatalog = () => {
    setShowCart(false);
    setShowWishlist(false);

    document
      .getElementById('catalog')
      ?.scrollIntoView({
        behavior: 'smooth',
      });
  };

  const openCart = () => {
    if (!user) {
      setShowLogin(true);
      return;
    }

    setShowWishlist(false);
    setShowCart(true);
  };

  const openWishlist = () => {
    if (!user) {
      setShowLogin(true);
      return;
    }

    setShowCart(false);
    setShowWishlist(true);
  };

  // --------------------------------------------------
  // ESTILOS DEL PANEL
  // --------------------------------------------------

  const panelStyle = {
    position: 'fixed',
    top: '0',
    right: '0',
    width: '380px',
    maxWidth: '92vw',
    height: '100vh',
    background: '#ffffff',
    zIndex: 1000,
    boxShadow: '-10px 0 30px rgba(0,0,0,0.2)',
    padding: '28px 22px',
    overflowY: 'auto',
  };

  const overlayStyle = {
    position: 'fixed',
    inset: '0',
    background: 'rgba(0,0,0,0.5)',
    zIndex: 999,
  };

  return (
    <div className="anime-store">
      {/* NAVBAR */}
      <header className="navbar">
        <div className="logo">
          <span>✦</span> Anime Store
        </div>

        <nav>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Inicio
          </button>

          <button onClick={goToCatalog}>
            Catálogo
          </button>

          <button onClick={openWishlist}>
            ❤️ Favoritos
            {user && wishlist.length > 0 && (
              <span> ({wishlist.length})</span>
            )}
          </button>

          <button onClick={openCart}>
            🛒 Carrito
            {user && cartCount > 0 && (
              <span> ({cartCount})</span>
            )}
          </button>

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
            <button
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
                setShowLogin(true);
              }}
            >
              👤 Iniciar sesión
            </button>
          )}
        </nav>
      </header>

          {/* MENSAJE */}
    {actionMessage && (
      <div className="toast-message">
        <span>{actionMessage}</span>

        <button
          onClick={() => setActionMessage('')}
          aria-label="Cerrar mensaje"
        >
          ×
        </button>
      </div>
    )}

      {/* LOGIN / REGISTRO */}
      {showLogin && (
        <div className="login-overlay">
          <div className="login-box">
            <button
              className="close-login"
              onClick={() => setShowLogin(false)}
            >
              ✕
            </button>

            <p className="hero-small">ANIME STORE</p>

            <h2>
              {authMode === 'login'
                ? 'Iniciar sesión'
                : 'Crear cuenta'}
            </h2>

            <p>
              {authMode === 'login'
                ? 'Ingresa a tu cuenta para continuar.'
                : 'Crea tu cuenta para guardar favoritos y compras.'}
            </p>

            {loginError && (
              <div className="login-error">
                {loginError}
              </div>
            )}

            <form onSubmit={handleAuth}>
              <label>Correo electrónico</label>

              <input
                type="email"
                placeholder="tucorreo@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {authMode === 'register' && (
                <>
                  <label>Teléfono</label>

                  <input
                    type="tel"
                    placeholder="3001234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </>
              )}

              <label>Contraseña</label>

              <input
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />

              <button
                type="submit"
                className="login-button"
                disabled={authLoading}
              >
                {authLoading
                  ? 'Procesando...'
                  : authMode === 'login'
                    ? 'Iniciar sesión'
                    : 'Crear cuenta'}
              </button>
            </form>

            <button
              onClick={() => {
                setLoginError('');
                setAuthMode(
                  authMode === 'login'
                    ? 'register'
                    : 'login'
                );
              }}
              style={{
                marginTop: '15px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                width: '100%',
              }}
            >
              {authMode === 'login'
                ? '¿No tienes cuenta? Crear una'
                : '¿Ya tienes cuenta? Iniciar sesión'}
            </button>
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

          <button
            className="hero-button"
            onClick={goToCatalog}
          >
            Explorar catálogo
          </button>
        </div>

        <div className="hero-decoration">
          ✦
        </div>
      </section>

      {/* CATÁLOGO */}
      <main className="catalog" id="catalog">
        <div className="catalog-header">
          <div>
            <p className="section-label">COLECCIÓN</p>

            <h2>Nuestros productos</h2>

            <p>
              Encuentra el producto perfecto para tu colección.
            </p>
          </div>
        </div>

        {/* CATEGORÍAS */}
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
            {filteredProducts.map((product) => {
              const favorite = isFavorite(product._id);

              return (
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

                    <h3>{product.name}</h3>

                    <p>{product.desc}</p>

                    <div className="product-footer">
                      <strong>
                        $
                        {product.price.toLocaleString(
                          'es-CO'
                        )}
                      </strong>

                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            toggleWishlist(product)
                          }
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            fontSize: '22px',
                          }}
                          title={
                            favorite
                              ? 'Quitar de favoritos'
                              : 'Agregar a favoritos'
                          }
                        >
                          {favorite ? '❤️' : '🤍'}
                        </button>

                        <button
                          className="cart-button"
                          disabled={!product.available}
                          onClick={() =>
                            addToCart(product)
                          }
                          title={
                            product.available
                              ? 'Agregar al carrito'
                              : 'Producto no disponible'
                          }
                        >
                          🛒
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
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

      {/* PANEL CARRITO */}
      {showCart && (
        <>
          <div
            style={overlayStyle}
            onClick={() => setShowCart(false)}
          />

          <aside style={panelStyle}>
            <button
              onClick={() => setShowCart(false)}
              style={{
                float: 'right',
                border: 'none',
                background: 'transparent',
                fontSize: '22px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>

            <h2>🛒 Tu carrito</h2>

            {shoppingLoading && (
              <p>Cargando carrito...</p>
            )}

            {!shoppingLoading && cart.length === 0 && (
              <p>Tu carrito está vacío.</p>
            )}

            {!shoppingLoading &&
              cart.map((item) => (
                <div
                  key={item.product._id}
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '15px 0',
                    borderBottom: '1px solid #eee',
                  }}
                >
                  <img
                    src={item.product.banner}
                    alt={item.product.name}
                    style={{
                      width: '75px',
                      height: '75px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                    }}
                  />

                  <div style={{ flex: 1 }}>
                    <strong>{item.product.name}</strong>

                    <p style={{ margin: '5px 0' }}>
                      $
                      {Number(
                        item.product.price || 0
                      ).toLocaleString('es-CO')}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <button
                        onClick={() =>
                          updateCart(
                            item.product,
                            Number(item.unit) - 1
                          )
                        }
                      >
                        -
                      </button>

                      <span>{item.unit}</span>

                      <button
                        onClick={() =>
                          updateCart(
                            item.product,
                            Number(item.unit) + 1
                          )
                        }
                      >
                        +
                      </button>

                      <button
                        onClick={() =>
                          removeFromCart(
                            item.product._id
                          )
                        }
                        style={{
                          marginLeft: 'auto',
                        }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </aside>
        </>
      )}

      {/* PANEL FAVORITOS */}
      {showWishlist && (
        <>
          <div
            style={overlayStyle}
            onClick={() => setShowWishlist(false)}
          />

          <aside style={panelStyle}>
            <button
              onClick={() => setShowWishlist(false)}
              style={{
                float: 'right',
                border: 'none',
                background: 'transparent',
                fontSize: '22px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>

            <h2>❤️ Favoritos</h2>

            {wishlist.length === 0 && (
              <p>Aún no tienes productos favoritos.</p>
            )}

            {wishlist.map((product) => (
              <div
                key={product._id}
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '15px 0',
                  borderBottom: '1px solid #eee',
                }}
              >
                <img
                  src={product.banner}
                  alt={product.name}
                  style={{
                    width: '75px',
                    height: '75px',
                    objectFit: 'cover',
                    borderRadius: '10px',
                  }}
                />

                <div style={{ flex: 1 }}>
                  <strong>{product.name}</strong>

                  <p>
                    $
                    {Number(
                      product.price || 0
                    ).toLocaleString('es-CO')}
                  </p>

                  <button
                    onClick={() =>
                      toggleWishlist(product)
                    }
                  >
                    Quitar
                  </button>

                  <button
                    onClick={() => {
                      addToCart(product);
                      setShowWishlist(false);
                    }}
                    disabled={!product.available}
                    style={{
                      marginLeft: '8px',
                    }}
                  >
                    🛒 Agregar
                  </button>
                </div>
              </div>
            ))}
          </aside>
        </>
      )}

      {/* FOOTER */}
      <footer>
        <p>✦ Anime Store</p>

        <span>
          Tu colección comienza aquí.
        </span>
      </footer>
    </div>
  );
}

export default App;
