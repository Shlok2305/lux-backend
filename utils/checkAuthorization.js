import jwt from "jsonwebtoken";

const checkAuthorization = (req, res, next) => {
 try {
  const token = req.headers.authorization?.split(" ")[1];
  console.log("token",token)
   if (!token) {
    console.log("huh!", req)
     return res.status(401).json({message: "Unauthorized"});
   }

   const decodedJwtData = jwt.verify(token, process.env.SUPABASE_JWT_SECRET);
   req.user=decodedJwtData
   req.token = token;
   next();
 } catch(error){
  console.log(error, "I guess this one")
   if(error instanceof jwt.TokenExpiredError){
     return res.status(401).json({message: "Token expired"});
   }
   return res.status(401).json({message: "Unauthorized error"});
 }
 // Verify token from supabase
}

export {checkAuthorization};