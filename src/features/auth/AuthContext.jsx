import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {getToken,removeToken} from '../../api/client';
const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [token,setToken]=useState(getToken());
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('mini_lms_user')||'null')}catch{return null}});
 useEffect(()=>{const expired=()=>{setToken(null);setUser(null);localStorage.removeItem('mini_lms_user')};window.addEventListener('auth:expired',expired);return()=>window.removeEventListener('auth:expired',expired)},[]);
 const login=nextUser=>{setToken(getToken());setUser(nextUser);localStorage.setItem('mini_lms_user',JSON.stringify(nextUser))};
 const logout=()=>{removeToken();localStorage.removeItem('mini_lms_user');setToken(null);setUser(null)};
 const value=useMemo(()=>({token,user,isAuthenticated:Boolean(token),login,logout}),[token,user]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
