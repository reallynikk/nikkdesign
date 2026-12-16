import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ButtonIcon } from './ButtonIcon';
import { getPortfolioVideo } from './portfolioMedia';
import { projects, projectHash, projectFromHash } from './projectCatalog';
import './Projects.css';

function trackGlassLight(event) {
  if (event.pointerType === 'touch') return;
  const node = event.currentTarget;
  const rect = node.getBoundingClientRect();
  node.style.setProperty('--glass-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
  node.style.setProperty('--glass-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
}

function ProjectDialog({ project, close, next }) {
  const dialog = useRef(null);
  const closeRef = useRef(close);
  const closingRef = useRef(false);
  closeRef.current = close;
  const requestClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    closeRef.current();
  };
  const following = projects[(projects.indexOf(project) + 1) % projects.length];
  useLayoutEffect(() => {
    const node = dialog.current;
    closingRef.current = false;
    if (!node.open) node.showModal();
    const onNativeClose = () => {
      // Ignore stale queued close events from StrictMode cleanup after remount.
      if (!node.open) requestClose();
    };
    const onNativeCancel = event => {
      event.preventDefault();
      requestClose();
    };
    node.addEventListener('close', onNativeClose);
    node.addEventListener('cancel', onNativeCancel);
    return () => {
      node.removeEventListener('close', onNativeClose);
      node.removeEventListener('cancel', onNativeCancel);
      if (node.open) node.close();
    };
  }, []);

  // Coordinate-based backdrop light-dismiss fallback for browsers without native closedby.
  useEffect(() => {
    const node = dialog.current;
    if (!node || 'closedBy' in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = event => {
      const rect = node.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    };
    const onDown = event => { pressedOutside = isOutside(event); };
    const onUp = event => { if (pressedOutside && isOutside(event)) requestClose(); pressedOutside = false; };
    node.addEventListener('pointerdown', onDown);
    node.addEventListener('pointerup', onUp);
    return () => {
      node.removeEventListener('pointerdown', onDown);
      node.removeEventListener('pointerup', onUp);
    };
  }, []);

  useLayoutEffect(() => {
    dialog.current.scrollTop = 0;
    dialog.current.querySelector('#case-title')?.focus({ preventScroll: true });
  }, [project]);

  return <dialog ref={dialog} className="case-view" closedby="any" aria-labelledby="case-title">
    <div className="case-content">
      <div className="case-nav">
        <button type="button" onClick={requestClose} className="case-back glass-btn" onPointerMove={trackGlassLight}>
          <ButtonIcon name="move-right" /><span>Все проекты</span>
        </button>
        <button type="button" onClick={requestClose} className="case-close glass-btn" aria-label="Закрыть проект" onPointerMove={trackGlassLight}>
          <ButtonIcon name="x" />
        </button>
      </div>
      <div className="case-body" key={project.slug}>
        <div className="case-copy">
          <p className="case-type">{project.type} · {project.year}</p>
          <h2 id="case-title" tabIndex={-1}>{project.title}</h2>
          <h3>Задача</h3>
          <p>{project.brief}</p>
          <h3>Моё решение</h3>
          <p>{project.solution}</p>
          <h3>Носители</h3>
          <p>{project.deliverables}</p>
          <a className="case-contact glass-btn" href="https://t.me/reallynikk" target="_blank" rel="noreferrer" onPointerMove={trackGlassLight}>
            <span>Обсудить проект</span><ButtonIcon name="arrow-up-right" />
          </a>
        </div>
        <div className="case-media">
          {project.media.map(({ image, width, height, video, caption, detail }, index) =>
            <figure key={image || video} className={detail ? 'case-detail' : undefined}>
              {image ? <img src={'/assets/' + image} alt={caption} width={width} height={height}
                loading={index > 1 ? 'lazy' : undefined} decoding="async"
                style={{ '--ratio': width / height }} /> :
                <video src={getPortfolioVideo(video).src} width={640} height={360}
                  controls playsInline muted preload="metadata" loading="lazy" aria-label={caption} />}
              <figcaption>{caption}</figcaption>
            </figure>
          )}
        </div>
      </div>
      <div className="case-footer">
        <button type="button" className="case-next glass-btn" onClick={() => next(following)} onPointerMove={trackGlassLight}>
          <span>Следующий проект</span>
          <strong>{following.title}</strong>
          <span className="glass-arrow" aria-hidden="true"><ButtonIcon name="move-right" /></span>
        </button>
      </div>
    </div>
  </dialog>;
}

export function Projects({ entered, section }) {
  const [selected, select] = useState(projects[0]);
  const [opened, setOpened] = useState(null);
  const list = useRef(null);

  // A shared case link enters at Works. Back closes a case without leaving the site.
  useEffect(() => {
    if (!entered) return;
    function readLocation() {
      const project = projectFromHash(location.hash);
      if (project || location.hash === '#works') {
        section.current.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      if (project) select(project);
      setOpened(project || null);
    }
    readLocation();
    window.addEventListener('hashchange', readLocation);
    return () => window.removeEventListener('hashchange', readLocation);
  }, [entered, section]);

  function open(event, project) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    history.pushState({ fromProjects: true }, '', projectHash(project));
    select(project);
    setOpened(project);
  }

  function close() {
    if (history.state?.fromProjects) history.back();
    else {
      history.replaceState(null, '', '#works');
      setOpened(null);
    }
  }

  function next(project) {
    history.replaceState(history.state, '', projectHash(project));
    select(project);
    setOpened(project);
  }

  function moveFocus(event, index) {
    const count = projects.length;
    const positions = { ArrowDown: (index + 1) % count, ArrowUp: (index + count - 1) % count, Home: 0, End: count - 1 };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    list.current.children[positions[event.key]].focus();
  }

  return <div className="works-track">
    <div className="works-stage">
      <div className="works-ambient" aria-hidden="true">
        {projects.map((project, index) => <img key={project.slug} alt="" src={'/assets/' + project.cover}
          fetchPriority={index > 0 ? 'low' : undefined}
          data-selected={selected === project} />)}
      </div>
      <div className="works-surface">
        <h2 id="works-title">Проекты</h2>
        <div className="works-index" ref={list}>
          {projects.map((project, index) => <a key={project.slug}
            href={projectHash(project)} className="works-item glass-btn" aria-haspopup="dialog"
            data-selected={project === selected}
            onPointerMove={event => {
              trackGlassLight(event);
              if (event.pointerType === 'mouse' && project !== selected) select(project);
            }}
            onFocus={event => {
              select(project);
              if (event.target.matches(':focus-visible') && section.current.getBoundingClientRect().top > 0) {
                section.current.scrollIntoView({ block: 'start', behavior: 'instant' });
              }
            }}
            onKeyDown={event => moveFocus(event, index)}
            onClick={event => open(event, project)}>
            <img className="works-thumb" src={'/assets/' + project.cover} alt="" width="48" height="48" />
            <span className="works-name">{project.title}</span>
            <span className="works-type">{project.type}</span>
            <span className="glass-arrow" aria-hidden="true"><ButtonIcon name="move-right" /></span>
          </a>)}
        </div>
        <a className="works-feature" href={projectHash(selected)} aria-haspopup="dialog"
          aria-label={'Смотреть проект «' + selected.title + '»'} onClick={event => open(event, selected)}>
          <div className="works-images">
            {projects.map((project, index) => <img key={project.slug} alt="" src={'/assets/' + project.cover}
              fetchPriority={index > 0 ? 'low' : undefined}
              data-selected={selected === project} data-cover={project.slug} />)}
          </div>
          <span className="works-open glass-btn" onPointerMove={trackGlassLight}>
            <span>Смотреть проект</span><ButtonIcon name="arrow-up-right" />
          </span>
        </a>
      </div>
    </div>
    {opened && <ProjectDialog project={opened} close={close} next={next} />}
  </div>;
}
