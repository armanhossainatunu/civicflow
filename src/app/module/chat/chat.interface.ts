export interface ISendChatMessagePayload{
    message: string;
    complaintId: string;
}
export interface IChatcomplaint{
    id: string;
    title: string;  
    description: string;
    status: string;
}

export interface IChatResponse{
    message: string;
    complaint: IChatcomplaint;
    
}