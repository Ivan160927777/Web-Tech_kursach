import {Link,NavLink,Outlet,useNavigate} from 'react-router-dom';
import {useAuth} from '../features/auth/AuthContext';
import {useQueryClient} from '@tanstack/react-query';
export default function Layout(){
 const {user,logout,isAuthenticated}=useAuth();const navigate=useNavigate();const qc=useQueryClient();
 function signOut(){logout();qc.clear();navigate('/login',{replace:true})}
 return <><header className="topbar"><Link to="/" className="brand"><span className="eyebrow">МИНИ-LMS</span><strong>Учись, не болей</strong><small>Короткие уроки, длинные знания.</small></Link>
 {isAuthenticated&&<nav className="topnav"><NavLink to="/courses">Мои курсы</NavLink>{user?.role==='TEACHER'&&<NavLink to="/courses/new">Создать курс</NavLink>}<NavLink to="/submissions">{user?.role==='TEACHER'?'Работы учеников':'Мои работы'}</NavLink></nav>}
 {isAuthenticated&&<div className="user-area"><span>{user?.username} · {user?.role==='TEACHER'?'Учитель':'Ученик'}</span><button className="button button-secondary" onClick={signOut}>Выйти</button></div>}
 {!isAuthenticated&&<nav className="topnav auth-nav"><NavLink to="/login">Войти</NavLink><NavLink to="/signup">Регистрация</NavLink></nav>}
 </header><main className="container"><Outlet/></main><footer>Учись, не болей · Mini-LMS</footer></>
}
