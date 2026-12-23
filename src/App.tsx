import { DemoBar } from './components/DemoBar';
import { ItemsTable } from './components/ItemsTable';
import { PayerDetails } from './components/PayerDetails';
import { StatusPanel } from './components/StatusPanel';
import { SummaryCard } from './components/SummaryCard';
import { order } from './model/order';
import { SCENARIOS } from './model/status';
import { useScenario } from './useScenario';

export function App() {
  const [scenario, setScenario] = useScenario();
  const { state } = SCENARIOS[scenario];

  return (
    <>
      <DemoBar current={scenario} onChange={setScenario} />
      <header className="topbar">
        <div className="page topbar-inner">
          <span className="brand">Кабинет покупателя</span>
          <span className="company">{order.payer.name}</span>
        </div>
      </header>
      <main className="page">
        <h1>Заявка № {order.number}</h1>
        <div className="overview">
          <StatusPanel
            order={order}
            state={state}
            onContinue={() => setScenario('payment')}
            onWait={() => setScenario('matching')}
          />
          <SummaryCard order={order} state={state} />
        </div>
        <ItemsTable order={order} state={state} />
        <PayerDetails payer={order.payer} />
      </main>
    </>
  );
}
