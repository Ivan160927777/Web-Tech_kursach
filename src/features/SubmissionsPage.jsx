import {useQuery} from '@tanstack/react-query';
import {lmsApi} from '../api/client';
import {useAuth} from '../features/auth/AuthContext';
import Notice from '../components/Notice';
export default function SubmissionsPage(){
 const {user}=useAuth();
 const q=useQuery({queryKey:['all-submissions'],queryFn:lmsApi.submissions});
 if(q.isLoading){return <div className="message loading">Загружаем работы…</div>;}
 if(q.isError){return <Notice type="error">{q.error.message}</Notice>;}
 return <><div className="intro"><div><span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span><h2>{user?.role==='TEACHER'?'Работы учеников':'Мои работы'}</h2><p className="muted">{user?.role==='TEACHER'?'Проверяйте ответы и выставляйте оценки на странице соответствующего курса.':'Отправленные задания и результаты проверки.'}</p></div></div>
 {q.data?.length?q.data.map(s=><article className="submission-card standalone" key={s.id}><div className="card-top"><strong>{s.assignment.title}</strong><span className={`pill ${s.grade?'published':'draft'}`}>{s.grade?`${s.grade.score}/100`:'На проверке'}</span></div>{user?.role==='TEACHER'&&<p>Ученик: {s.student?.username}</p>}<p>{s.answer}</p><small>Отправлено: {new Date(s.submittedAt).toLocaleString()}</small>{s.grade&&<p className="grade-result">Комментарий: {s.grade.comment||'Без комментария'}</p>}</article>):<div className="message">Отправленных работ пока нет.</div>}
 </>
}
