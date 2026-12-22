import {Link,useNavigate,useParams} from 'react-router-dom';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {coursesApi,lmsApi} from '../../api/client';
import {useAuth} from '../auth/AuthContext';
import Notice from '../../components/Notice';
import {useState} from 'react';

function AssignmentPanel({assignment,teacher,onRefresh}){
 const [answer,setAnswer]=useState(assignment.submissions?.[0]?.answer||'');
 const [score,setScore]=useState(assignment.submissions?.[0]?.grade?.score??'');
 const [comment,setComment]=useState(assignment.submissions?.[0]?.grade?.comment||'');
 const [error,setError]=useState('');
 const work=useQuery({queryKey:['assignment-submissions',assignment.id],queryFn:()=>lmsApi.assignmentSubmissions(assignment.id),enabled:teacher});
 const submit=useMutation({mutationFn:()=>lmsApi.submit(assignment.id,answer),onSuccess:()=>{setError('');onRefresh()},onError:e=>setError(e.message)});
 const grade=useMutation({mutationFn:id=>lmsApi.grade(id,{score:Number(score),comment}),onSuccess:()=>{setError('');work.refetch()},onError:e=>setError(e.message)});
 return <article className="assignment-card"><h4>{assignment.title}</h4><p>{assignment.description}</p>{assignment.dueDate&&<small>Срок: {new Date(assignment.dueDate).toLocaleDateString()}</small>}
 {error&&<Notice type="error">{error}</Notice>}
 {!teacher&&<><label>Ваш ответ<textarea rows="4" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Напишите решение или ссылку на работу"/></label><button className="button button-primary" disabled={submit.isPending||!answer.trim()} onClick={()=>submit.mutate()}>{assignment.submissions?.[0]?'Обновить отправленный ответ':'Отправить учителю'}</button>{assignment.submissions?.[0]?.grade&&<p className="grade-result">Оценка: <strong>{assignment.submissions[0].grade.score}/100</strong> · {assignment.submissions[0].grade.comment}</p>}</>}
 {teacher&&<div className="teacher-work"><h5>Сданные работы</h5>{work.isLoading?'Загрузка…':work.data?.length?work.data.map(s=><div className="submission-card" key={s.id}><strong>{s.student?.username||'Ученик'}</strong><p>{s.answer}</p><small>{new Date(s.submittedAt).toLocaleString()}</small><div className="grade-row"><label>Оценка (0–100)<input type="number" min="0" max="100" value={score} onChange={e=>setScore(e.target.value)} placeholder={s.grade?.score??'0–100'}/></label><label>Комментарий<input value={comment} onChange={e=>setComment(e.target.value)} placeholder="Комментарий учителя"/></label><button className="button button-primary" disabled={grade.isPending||score===''||Number(score)<0||Number(score)>100} onClick={()=>grade.mutate(s.id)}>Выставить оценку</button></div>{s.grade&&<small>Текущая оценка: {s.grade.score}/100</small>}</div>):<p className="muted">Пока никто не отправил решение.</p>}</div>}
 </article>
}
export default function CourseDetailPage(){
 const {id}=useParams(),navigate=useNavigate(),qc=useQueryClient();const {user}=useAuth();const teacher=user?.role==='TEACHER';
 const [error,setError]=useState(''),[moduleTitle,setModuleTitle]=useState(''),[lessonDraft,setLessonDraft]=useState({}),[assignment,setAssignment]=useState({title:'',description:''}),[username,setUsername]=useState('');
 const query=useQuery({queryKey:['course',id],queryFn:()=>coursesApi.get(id)});
 const refresh=()=>{qc.invalidateQueries({queryKey:['course',id]});qc.invalidateQueries({queryKey:['courses']});};
 const addModule=useMutation({mutationFn:()=>coursesApi.addModule(id,{title:moduleTitle}),onSuccess:()=>{setModuleTitle('');refresh()},onError:e=>setError(e.message)});
 const addLesson=useMutation({mutationFn:({moduleId,data})=>lmsApi.addLesson(moduleId,data),onSuccess:()=>{setLessonDraft({});refresh()},onError:e=>setError(e.message)});
 const addAssignment=useMutation({mutationFn:()=>coursesApi.addAssignment(id,assignment),onSuccess:()=>{setAssignment({title:'',description:''});refresh()},onError:e=>setError(e.message)});
 const addStudent=useMutation({mutationFn:()=>coursesApi.addStudent(id,username),onSuccess:()=>{setUsername('');qc.invalidateQueries({queryKey:['students',id]})},onError:e=>setError(e.message)});
 const students=useQuery({queryKey:['students',id],queryFn:()=>coursesApi.students(id),enabled:teacher});
 const remove=useMutation({mutationFn:()=>coursesApi.remove(id),onSuccess:()=>{qc.invalidateQueries({queryKey:['courses']});navigate('/courses')},onError:e=>setError(e.message)});
 if(query.isLoading){return <div className="message loading">Загружаем курс…</div>;}
 if(query.isError){return <><Notice type="error">{query.error.message}</Notice><Link to="/courses">← К курсам</Link></>;}
 const c=query.data;
 return <section className="course-detail">
  <Link className="back-link" to="/courses">← Мои курсы</Link>
  <div className="detail-heading"><div><span className={`pill ${c.published?'published':'draft'}`}>{c.published?'Опубликован':'Черновик'}</span><span className="eyebrow">{c.level}</span><h2>{c.title}</h2><p>{c.description}</p></div>{teacher&&<div className="actions"><Link className="button button-secondary" to={`/courses/${id}/edit`}>Редактировать</Link><button className="button button-danger" onClick={()=>{if(window.confirm('Удалить курс вместе с материалами?')){remove.mutate()}}}>Удалить</button></div>}</div>
  {error&&<Notice type="error">{error}</Notice>}
  {teacher&&<div className="management-grid">
   <form className="inline-form" onSubmit={e=>{e.preventDefault();addModule.mutate()}}><h3>Добавить модуль</h3><input value={moduleTitle} onChange={e=>setModuleTitle(e.target.value)} placeholder="Название модуля" required/><button className="button button-primary" disabled={addModule.isPending}>Добавить</button></form>
   <form className="inline-form" onSubmit={e=>{e.preventDefault();addStudent.mutate()}}><h3>Добавить ученика</h3><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Логин ученика" required/><button className="button button-primary" disabled={addStudent.isPending}>Подключить</button><small>Ученик должен быть зарегистрирован.</small></form>
   <form className="inline-form" onSubmit={e=>{e.preventDefault();addAssignment.mutate()}}><h3>Новое задание</h3><input value={assignment.title} onChange={e=>setAssignment({...assignment,title:e.target.value})} placeholder="Название задания" required/><textarea rows="3" value={assignment.description} onChange={e=>setAssignment({...assignment,description:e.target.value})} placeholder="Описание задания" required/><button className="button button-primary" disabled={addAssignment.isPending}>Создать задание</button></form>
  </div>}
  {teacher&&<section className="students-panel"><h3>Ученики курса</h3>{students.data?.length?students.data.map(s=><span className="student-chip" key={s.id}>{s.username}</span>):<p className="muted">Пока нет подключённых учеников.</p>}</section>}
  <section className="content-section"><h3>Программа курса</h3>{c.modules?.length?c.modules.map(m=><article className="module-card" key={m.id}><h4>{m.title}</h4>{m.lessons?.map(l=><details className="lesson-item" key={l.id}><summary>{l.title}</summary><div className="lesson-content">{l.content}</div></details>)}{teacher&&<form className="lesson-form" onSubmit={e=>{e.preventDefault();const d=lessonDraft[m.id]||{};addLesson.mutate({moduleId:m.id,data:d})}}><input placeholder="Название урока" value={lessonDraft[m.id]?.title||''} onChange={e=>setLessonDraft({...lessonDraft,[m.id]:{...lessonDraft[m.id],title:e.target.value}})} required/><textarea rows="3" placeholder="Текст урока" value={lessonDraft[m.id]?.content||''} onChange={e=>setLessonDraft({...lessonDraft,[m.id]:{...lessonDraft[m.id],content:e.target.value}})} required/><button className="button button-secondary">Добавить урок</button></form>}</article>):<div className="message">Программа пока не добавлена.{teacher?' Создайте первый модуль выше.':''}</div>}</section>
  <section className="content-section"><h3>Задания</h3>{c.assignments?.length?c.assignments.map(a=><AssignmentPanel key={a.id} assignment={a} teacher={teacher} onRefresh={refresh}/>):<div className="message">Заданий пока нет.</div>}</section>
 </section>
}
