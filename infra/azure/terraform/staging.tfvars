environment = "staging"
location = "eastus"
resource_group_name = "enterprise-ai-staging-rg"
cluster_name = "enterprise-ai-staging-aks"
acr_name = "enterpriseaistagingacr"
key_vault_name = "enterprise-ai-staging-kv"
node_count = 2
node_vm_size = "Standard_D4s_v3"
tags = {
  project     = "enterprise-ai-workflow-copilot"
  environment = "staging"
}
