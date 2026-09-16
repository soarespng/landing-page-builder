import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props={children:ReactNode;scope:'Studio'|'Preview'}
type State={error?:Error}
export class StudioErrorBoundary extends Component<Props,State>{state:State={};static getDerivedStateFromError(error:Error){return{error}}componentDidCatch(error:Error,info:ErrorInfo){console.error(`[${this.props.scope}] component failure`,error,info.componentStack)}render(){if(this.state.error)return <main className="studio-error" role="alert"><p>{this.props.scope} encontrou um erro de renderização.</p><h1>O projeto foi preservado.</h1><pre>{this.state.error.message}</pre><button type="button" onClick={()=>this.setState({error:undefined})}>Tentar novamente</button></main>;return this.props.children}}
