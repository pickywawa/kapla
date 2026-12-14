import * as T from 'three'
// Orthographic depth in view-space units. Sample paired directions so flat
// faces stay bright while contact edges and recessed joints pick up shade.
export function ambient(renderer){
 const rt=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const mat=new T.ShaderMaterial({
  uniforms:{image:{value:rt.texture},depth:{value:rt.depthTexture},texel:{value:new T.Vector2()},range:{value:1},scale:{value:1}},
  vertexShader:`varying vec2 v;
  void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D image,depth;
  uniform vec2 texel;
  uniform float range,scale;
  varying vec2 v;
  float dz(vec2 d,float z){return (z-texture2D(depth,v+texel*d).x)*range;}
  float slope(vec2 d,float z){
    float a=dz(d,z),b=-dz(-d,z);
    return abs(a)<abs(b)?a:b;
  }
  void main(){
   vec4 c=texture2D(image,v);
   if(c.a<.001){gl_FragColor=vec4(0.);return;}
   float z=texture2D(depth,v).x;
   vec3 norm=normalize(vec3(-slope(vec2(1.,0.),z),-slope(vec2(0.,1.),z),scale));
   float shadow=0.;
   float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 dir=vec2(cos(angle),sin(angle));
   for(int i=0;i<24;i++){
    float s=(float(i)+1.)/24.;
    vec2 d=floor(dir*(1.+s*s*3.5/scale)+.5);
    vec3 delta=vec3(d*scale,dz(d,z));
    float l=length(delta);
    shadow+=max(.0,dot(norm,delta)/max(l,.0001)-.085)*(1.-smoothstep(.15,6.,l));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   c.rgb*=exp(-shadow*vec3(.118,.145,.172));
   gl_FragColor=c;
   #include <colorspace_fragment>
  }`
 })
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 const pixels=new T.Vector2()
 return function draw(world,cam){
  renderer.getDrawingBufferSize(pixels)
  rt.setSize(pixels.x,pixels.y)
  mat.uniforms.texel.value.set(1/pixels.x,1/pixels.y)
  mat.uniforms.range.value=cam.far-cam.near
  mat.uniforms.scale.value=(cam.top-cam.bottom)/cam.zoom/pixels.y
  renderer.setRenderTarget(rt);renderer.render(world,cam);renderer.setRenderTarget(null);renderer.render(scene,eye)
 }
}
