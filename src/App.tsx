import { useEffect, useRef } from 'react';
import { DemoMenu } from './components/DemoMenu';
import { Logo } from './components/icons';
import { Link } from './components/Link';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { useCabinet } from './useCabinet';

export function App() {
  const { route, orders, error, reload, navigate, decide, ask, api, hrefOf, demoMenu } = useCabinet();
  const order = route.page === 'order' ? orders?.find((o) => o.number === route.number) : undefined;
  const company = orders?.[0]?.payer.name;
  const title = route.page === 'orders' ? 'Заявки' : `Заявка № ${route.number}`;
  const shownTitle = useRef(title);

  useEffect(() => {
    document.title = `${title} · Кабинет покупателя`;
    if (shownTitle.current !== title) document.querySelector('h1')?.focus(); // экран сменился без перезагрузки
    shownTitle.current = title;
  }, [title]);

  return (
    <>
      <header className="topbar">
        <div className="page topbar-inner">
          <span className="brand"><Logo /> Кабинет покупателя</span>
          {company && <span className="company">{company}</span>}
        </div>
      </header>
      <main className="page">
        {error && (
          <div className="card message" role="alert">
            <p>{error}</p>
            <button type="button" className="button" onClick={() => void reload()}>Попробовать ещё раз</button>
          </div>
        )}
        {!orders && !error && <p className="message" role="status">Загружаем заявки…</p>}
        {orders && route.page === 'orders' && <OrdersPage orders={orders} navigate={navigate} hrefOf={hrefOf} />}
        {orders && route.page === 'order' && !order && (
          <div className="card message">
            <h1 tabIndex={-1}>Заявка не найдена</h1>
            <p>Проверьте номер или выберите заявку из списка.</p>
            <Link to="?view=orders" navigate={navigate} className="button">Все заявки</Link>
          </div>
        )}
        {order && (
          <OrderPage
            key={order.number}
            order={order}
            navigate={navigate}
            decide={(decision) => decide(order.number, decision)}
            ask={(text) => ask(order.number, text)}
            api={api}
          />
        )}
      </main>
      {demoMenu && <aside aria-label="Управление демо"><DemoMenu {...demoMenu} /></aside>}
    </>
  );
}
