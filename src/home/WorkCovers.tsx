import { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { isPlainClick } from '../lib/pageTransition';
import { WORK, WorkItem } from './config';

/* Selected works on a phone: every cover out on the page, its name and the same
   few words as in the desktop list underneath. (The arrangement is after franceszhao.ca on a phone.)

   Each picture is the case study's own cover (ProjectCover), saved as one
   image: the drawn covers are half a megabyte each, too much for six of them
   on a phone. When a cover changes, save its picture again. */

export function WorkCovers({ onOpen }: { onOpen: (item: WorkItem, cover: HTMLElement | null) => void }) {
  return (
    <section className="covers" aria-label="Selected works">
      <ul className="covers__list">
        {WORK.map((item, i) => (
          <li key={item.slug}>
            <Link
              to={item.link}
              className="covers__item"
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                onOpen(item, e.currentTarget.querySelector<HTMLElement>('.covers__cover'));
              }}
            >
              <span className="covers__cover" style={{ '--tint': item.cover.tint } as CSSProperties}>
                <img src={`/covers/phone/${item.slug}.webp`} alt="" width={1120} height={700} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
              </span>
              <span className="covers__name">
                {item.cover.client}
                <span className="covers__year">{item.year}</span>
              </span>
              <span className="covers__text">{item.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
