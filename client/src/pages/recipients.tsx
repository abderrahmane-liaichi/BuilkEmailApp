import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileText, X, CheckCircle, AlertCircle } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Recipient } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Recipients() {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();

  const { data: recipients, isLoading } = useQuery<Recipient[]>({
    queryKey: ["/api/recipients"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch("/api/recipients/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipients"] });
      toast({
        title: "Upload Successful",
        description: `Added ${data.count} recipients`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", "/api/recipients", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipients"] });
      toast({
        title: "Cleared",
        description: "All recipients removed",
      });
    },
  });

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.name.endsWith(".txt"))) {
      uploadMutation.mutate(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV or TXT file",
        variant: "destructive",
      });
    }
  }, [uploadMutation, toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-recipients">
            Recipients
          </h1>
          <p className="text-muted-foreground mt-2">
            Upload and manage email recipient lists (CSV or TXT format)
          </p>
        </div>
        {recipients && recipients.length > 0 && (
          <Button
            variant="outline"
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending}
            data-testid="button-clear-recipients"
          >
            <X className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      <Card
        className={`border-2 border-dashed transition-colors ${
          isDragging ? "border-primary bg-primary/5" : "border-border"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        data-testid="dropzone-recipients"
      >
        <CardContent className="p-12">
          <div className="flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Upload className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {uploadMutation.isPending ? "Uploading..." : "Upload Recipient List"}
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              Drag and drop your CSV or TXT file here, or click to browse. File should contain one email per line.
            </p>
            <div className="flex gap-3">
              <Button asChild disabled={uploadMutation.isPending} data-testid="button-browse-file">
                <label className="cursor-pointer">
                  <FileText className="h-4 w-4 mr-2" />
                  Browse Files
                  <input
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                </label>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Supports CSV and TXT formats with personalization fields
            </p>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="p-6">
            <div className="h-64 rounded-md bg-muted animate-pulse" />
          </CardContent>
        </Card>
      ) : recipients && recipients.length > 0 ? (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-success" />
                <h3 className="text-lg font-semibold">
                  {recipients.length.toLocaleString()} Recipients Loaded
                </h3>
              </div>
              <Badge variant="secondary" data-testid="badge-recipient-count">
                {recipients.length} total
              </Badge>
            </div>
            
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {recipients.slice(0, 100).map((recipient, index) => (
                <div
                  key={recipient.id}
                  className="flex items-center gap-3 p-3 rounded-md border border-border text-sm"
                  data-testid={`recipient-${index}`}
                >
                  <div className="h-2 w-2 rounded-full bg-success" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{recipient.email}</p>
                    {recipient.name && (
                      <p className="text-xs text-muted-foreground">{recipient.name}</p>
                    )}
                  </div>
                  {recipient.customFields && Object.keys(recipient.customFields).length > 0 && (
                    <Badge variant="outline" className="text-xs">
                      {Object.keys(recipient.customFields).length} fields
                    </Badge>
                  )}
                </div>
              ))}
              {recipients.length > 100 && (
                <p className="text-center text-sm text-muted-foreground pt-4">
                  Showing first 100 of {recipients.length} recipients
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <AlertCircle className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
          <p>No recipients uploaded yet</p>
          <p className="text-sm mt-1">Upload a CSV or TXT file to get started</p>
        </div>
      )}
    </div>
  );
}
