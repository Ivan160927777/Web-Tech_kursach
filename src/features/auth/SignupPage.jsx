import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {authApi} from '../../api/client';
import {useAuth} from './AuthContext';
import Notice from '../../components/Notice';

export default function SignupPage(){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const {login}=useAuth(),navigate=useNavigate();
 const {register,handleSubmit,watch,formState:{errors}}=useForm({defaultValues:{role:'STUDENT'}});
 async function submit(v){
  setError('');setBusy(true);
  try{const user=await authApi.signup({email:v.email,username:v.username,password:v.password,role:v.role});login(user);navigate('/courses')}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="form-card auth-card">
  <span className="eyebrow">НОВЫЙ АККАУНТ</span><h2>Регистрация</h2>
  <p className="muted">Выберите роль: изменить её после регистрации нельзя.</p>
  {error&&<Notice type="error">{error}</Notice>}
  <form onSubmit={handleSubmit(submit)} noValidate>
   <label>Логин<input autoComplete="username" placeholder="например, ivan_teacher" {...register('username',{required:'Введите логин',minLength:{value:3,message:'Минимум 3 символа'},maxLength:{value:24,message:'Максимум 24 символа'},pattern:{value:/^[a-zA-Z0-9_]+$/,message:'Только латинские буквы, цифры и _'}})}/></label>
   {errors.username&&<p className="form-error">{errors.username.message}</p>}
   <label>Email<input type="email" autoComplete="email" {...register('email',{required:'Введите email'})}/></label>
   {errors.email&&<p className="form-error">{errors.email.message}</p>}
   <label>Роль<select {...register('role',{required:true})}><option value="STUDENT">Ученик</option><option value="TEACHER">Учитель</option></select></label>
   <label>Пароль<input type="password" autoComplete="new-password" {...register('password',{required:'Введите пароль',minLength:{value:8,message:'Минимум 8 символов'},maxLength:{value:72,message:'Максимум 72 символа'}})}/></label>
   {errors.password&&<p className="form-error">{errors.password.message}</p>}
   <label>Повторите пароль<input type="password" autoComplete="new-password" {...register('confirm',{validate:v=>v===watch('password')||'Пароли не совпадают'})}/></label>
   {errors.confirm&&<p className="form-error">{errors.confirm.message}</p>}
   <button className="button button-primary" disabled={busy}>{busy?'Создаём аккаунт…':'Зарегистрироваться'}</button>
  </form><p className="muted">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
 </section>
}
