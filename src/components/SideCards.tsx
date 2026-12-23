import { type FormEvent, useState } from 'react';
import { time } from '../format';
import type { Order } from '../model/types';

export function HistoryCard({ events }: { events: Order['events'] }) {
  return (
    <section className="card history" aria-labelledby="history-title">
      <h2 id="history-title">История</h2>
      <ol>
        {events.toReversed().map((event, index) => (
          <li key={events.length - index}>
            {event.text}
            {event.at && <time dateTime={event.at}>{time(event.at)}</time>}
          </li>
        ))}
      </ol>
    </section>
  );
}

interface QuestionProps {
  questions: Order['questions'];
  ask: (text: string) => Promise<void>;
}

export function QuestionCard({ questions, ask }: QuestionProps) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('busy');
    try {
      await ask(text.trim());
      setText('');
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <section className="card question" aria-labelledby="question-title">
      <h2 id="question-title">Вопрос менеджеру</h2>
      {questions.length > 0 && (
        <ul>
          {questions.map((question, index) => (
            <li key={index}>{question.text}{question.at && <time dateTime={question.at}>{time(question.at)}</time>}</li>
          ))}
        </ul>
      )}
      <form onSubmit={(event) => void submit(event)}>
        <label htmlFor="question">Что уточнить по заявке?</label>
        <textarea id="question" rows={3} required minLength={3} maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="button" disabled={status === 'busy' || text.trim().length < 3}>Отправить вопрос</button>
        <p className="note" role="status">
          {status === 'sent' && 'Вопрос сохранён. В прототипе менеджера нет, поэтому ответ не придёт.'}
          {status === 'failed' && 'Не получилось отправить. Попробуйте ещё раз.'}
        </p>
      </form>
    </section>
  );
}

export function PayerCard({ payer }: { payer: Order['payer'] }) {
  const rows = [['Плательщик', payer.name], ['ИНН', payer.inn], ['КПП', payer.kpp], ['Адрес', payer.address], ['Почта', payer.email]];
  return (
    <section className="card payer" aria-labelledby="payer-title">
      <h2 id="payer-title">Реквизиты плательщика</h2>
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <p className="note">{payer.note}</p>
    </section>
  );
}
