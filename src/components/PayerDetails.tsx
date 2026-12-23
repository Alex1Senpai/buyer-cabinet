import type { Order } from '../model/order';

export function PayerDetails({ payer }: { payer: Order['payer'] }) {
  const rows = [
    ['Плательщик', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Почта', payer.email],
  ];

  return (
    <section className="card payer" aria-labelledby="payer-title">
      <h2 id="payer-title">Реквизиты плательщика</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="note">{payer.note}</p>
    </section>
  );
}
