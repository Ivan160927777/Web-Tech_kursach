import {useState} from 'react';import {Link} from 'react-router-dom';import {useQuery} from '@tanstack/react-query';import {coursesApi} from '../../api/client';import {useAuth} from '../auth/AuthContext';import Notice from '../../components/Notice';
export default function CourseListPage(){
 const {user}=useAuth();const [q,setQ]=useState(''),[level,setLevel]=useState('all'),[status,setStatus]=useState('all');
 const query=useQuery({queryKey:['courses',{q,level,status}],queryFn:()=>coursesApi.list({q,level,status})});
 const courses=Array.isArray(query.data)?query.data:(query.data?.courses||[]);
 return <><div className="intro"><div><span className="eyebrow">{user?.role==='TEACHER'?'КАБИНЕТ УЧИТЕЛЯ':'КАБИНЕТ УЧЕНИКА'}</span><h2>{user?.role==='TEACHER'?'Мои курсы':'Моё обучение'}</h2><p className="muted">{user?.role==='TEACHER'?'Создавайте курсы и отслеживайте обучение учеников.':'Курсы, к которым вас подключили учителя.'}</p></div>{user?.role==='TEACHER'&&<Link className="button button-primary" to="/courses/new">+ Новый курс</Link>}</div>
 <div className="toolbar"><label className="search-field">Поиск<input value={q} onChange={e=>setQ(e.target.value)} placeholder="Название или описание"/></label><label>Уровень<select value={level} onChange={e=>setLevel(e.target.value)}><option value="all">Все уровни</option><option>Начальный</option><option>Средний</option><option>Продвинутый</option></select></label>{user?.role==='TEACHER'&&<label>Статус<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Все</option><option value="published">Опубликованные</option><option value="draft">Черновики</option></select></label>}</div>
 <div className="status-row"><p className="muted">{query.isSuccess?`Курсов: ${courses.length}`:'Загрузка курсов'}</p></div>
 {query.isLoading&&<div className="message loading">Загружаем курсы…</div>}
 {query.isError&&<Notice type="error">Не удалось загрузить курсы: {query.error.message}</Notice>}
 {query.isSuccess&&courses.length===0&&<div className="message">{user?.role==='TEACHER'?'Курсов пока нет. Создайте первый курс.':'Вас пока не добавили ни на один курс. Попросите учителя добавить ваш логин.'}</div>}
 {query.isSuccess&&courses.length>0&&<div className="course-grid">{courses.map(c=><article className="course-card" key={c.id}><div className="card-top"><span className={`pill ${c.published?'published':'draft'}`}>{c.published?'Опубликован':'Черновик'}</span></div><h3>{c.title}</h3><p className="description">{c.description}</p><div className="card-meta"><span>{c.level}</span><span>{c._count?.modules||0} модулей</span><span>{c._count?.assignments||0} заданий</span></div><div className="card-bottom"><Link className="details-button" to={`/courses/${c.id}`}>Открыть курс →</Link></div></article>)}</div>}
 </>
}
