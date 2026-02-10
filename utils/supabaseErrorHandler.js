// /D:/Lux_Backend/utils/supabaseErrorHandler.js

const supabaseErrorHandler = (res, error) => {
  if (error && error.message && error.code) {
    if(error.code === "PGRST116"){
      return res.status(401).json({
        status: "Bad Request"
      })
    }
    res.status(400).json( {
      message: "Something went wrong!"
    });
  } else {
    console.log(error, "huh?");
    res.status(500).json( {
      message: 'Internal Server Error'
    });
  }
}

export default supabaseErrorHandler