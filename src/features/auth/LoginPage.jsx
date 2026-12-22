import {useState} from 'react';import {Link,useLocation,useNavigate} from 'react-router-dom';import {useForm} from 'react-hook-form';import {authApi} from '../../api/client';import {useAuth} from './AuthContext';import Notice from '../../components/Notice';
export default function LoginPage(){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);const {login}=useAuth();const navigate=useNavigate(),location=useLocation();
 const {
     register,handleSubmit,
     formState:{errors}}=useForm();
 async function submit(values){setError('');setBusy(true);try{const user=await authApi.login(values);login(user);navigate(location.state?.from?.pathname||'/courses',{replace:true})}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="form-card auth-card"><span className="eyebrow">ДОБРО ПОЖАЛОВАТЬ</span>
     <h2>Вход в Mini-LMS</h2>
     <p className="muted">Войдите, чтобы продолжить обучение или управление курсами.</p>
     {error&&<Notice type="error">{error}</Notice>}<form onSubmit={handleSubmit(submit)} noValidate><label>Логин или email<input type="text" placeholder="Логин или email" autoComplete="username" {...register('login',{required:'Введите логин или email'})}/></label>{errors.login&&<p className="form-error">{errors.login.message}</p>}<label>Пароль<input type="password" placeholder="Введите пароль" autoComplete="current-password" {...register('password',{required:'Введите пароль'})}/></label>{errors.password&&<p className="form-error">{errors.password.message}</p>}<button className="button button-primary" disabled={busy}>{busy?'Входим…':'Войти'}</button></form><p className="muted">Нет аккаунта? <Link to="/signup">Зарегистрироваться</Link></p></section>
}
